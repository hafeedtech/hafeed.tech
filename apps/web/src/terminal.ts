// Easter egg: a read-only terminal to browse the site's Markdown files.
// Open it with ` (backquote), the Konami code, or /#terminal.
//
// Everything here is pure: the update function runs commands through
// `runCommand` and turns the returned effect into the app's Commands.

import { Array, Option, Schema, pipe } from 'effect'

import { BANNER } from './banner'
import { IDENTITY, type Language, TECHNOLOGIES, localize } from './content'
import { ALL_POSITIONS, llmsTxt, pageMarkdown, pagePath } from './markdown'
import { ALL_PATHS } from './route'
import { robotsTxt } from './seo'
import { entryOf } from './table'

// SESSION

export const TerminalLineKind = Schema.Literals([
  'Prompt',
  'Output',
  'Error',
  'Muted',
  // Never wrapped (ASCII art): scrolls sideways on narrow screens.
  'Art',
  // The opening banner: like Art, but scaled down to always fit the width.
  'Banner',
])
export type TerminalLineKind = typeof TerminalLineKind.Type

export const TerminalLine = Schema.Struct({
  kind: TerminalLineKind,
  text: Schema.String,
})
export type TerminalLine = typeof TerminalLine.Type

export const TerminalSession = Schema.Struct({
  cwd: Schema.String,
  input: Schema.String,
  lines: Schema.Array(TerminalLine),
  history: Schema.Array(Schema.String),
  // Position while browsing the history with ↑/↓; equals history.length
  // when editing a fresh line.
  historyIndex: Schema.Number,
  // The line being typed before browsing the history, restored when ↓
  // comes back past the most recent entry.
  draft: Schema.String,
})
export type TerminalSession = typeof TerminalSession.Type

export type TerminalEffect =
  | Readonly<{ _tag: 'None' }>
  | Readonly<{ _tag: 'Close' }>
  | Readonly<{ _tag: 'Navigate'; path: string }>
  | Readonly<{ _tag: 'ToggleTheme' }>
  | Readonly<{ _tag: 'ToggleLanguage' }>
  | Readonly<{ _tag: 'OpenMail' }>

const NONE: TerminalEffect = { _tag: 'None' }

const navigate = (path: string): TerminalEffect => ({ _tag: 'Navigate', path })

const USER = 'visitor'
const HOST = IDENTITY.domain

const line = (kind: TerminalLineKind, text: string): TerminalLine => ({
  kind,
  text,
})
const out = (text: string): TerminalLine => line('Output', text)
const err = (text: string): TerminalLine => line('Error', text)
const muted = (text: string): TerminalLine => line('Muted', text)
const art = (text: string): TerminalLine => line('Art', text)

const t = (language: Language, fr: string, en: string): string =>
  localize(language, { fr, en })

export const displayCwd = (cwd: string): string =>
  cwd === '/' ? '~' : `~${cwd}`

export const promptText = (cwd: string): string =>
  `${USER}@${HOST}:${displayCwd(cwd)}$`

export { BANNER } from './banner'

export const welcomeLines = (
  language: Language,
): ReadonlyArray<TerminalLine> => [
  ...Array.map(BANNER, text => line('Banner', text)),
  out(''),
  muted(`${HOST} — terminal v1.0 (tty1)`),
  muted(
    t(
      language,
      'Tapez `help` pour la liste des commandes, `exit` ou Échap pour quitter.',
      'Type `help` to list the commands, `exit` or Esc to leave.',
    ),
  ),
  out(''),
]

export const openSession = (language: Language): TerminalSession => ({
  cwd: '/',
  input: '',
  lines: welcomeLines(language),
  history: [],
  historyIndex: 0,
  draft: '',
})

// FILE SYSTEM

export type FileSystem = ReadonlyMap<string, string>

// Every page in Markdown (in the current language), llms.txt, robots.txt,
// and the hidden /.md alias of the home page (`ls -a` reveals it).
export const buildFileSystem = (language: Language): FileSystem =>
  new Map<string, string>([
    ...Array.map(
      ALL_POSITIONS,
      position =>
        [pagePath(position), pageMarkdown(position, language)] as const,
    ),
    ['/.md', pageMarkdown({ column: 0, row: 0 }, language)],
    ['/llms.txt', llmsTxt()],
    ['/robots.txt', robotsTxt()],
  ])

const normalize = (segments: ReadonlyArray<string>): string => {
  const stack: Array<string> = []
  for (const segment of segments) {
    if (segment === '' || segment === '.') {
      continue
    }
    if (segment === '..') {
      stack.pop()
    } else {
      stack.push(segment)
    }
  }
  return `/${stack.join('/')}`
}

export const resolvePath = (cwd: string, arg: string): string => {
  const trimmed = arg.trim()
  if (trimmed === '' || trimmed === '~') {
    return '/'
  }
  const base = trimmed.startsWith('/')
    ? []
    : trimmed.startsWith('~')
      ? []
      : cwd.split('/')
  const rest = trimmed.replace(/^~\/?/, '').split('/')
  return normalize([...base, ...rest])
}

export const isDirectory = (fs: FileSystem, path: string): boolean =>
  path === '/' || [...fs.keys()].some(file => file.startsWith(`${path}/`))

type Entry = Readonly<{ name: string; isDir: boolean; path: string }>

const entriesOf = (
  fs: FileSystem,
  dir: string,
  showHidden: boolean,
): ReadonlyArray<Entry> => {
  const prefix = dir === '/' ? '/' : `${dir}/`
  const names = new Map<string, Entry>()
  for (const file of fs.keys()) {
    if (!file.startsWith(prefix)) {
      continue
    }
    const rest = file.slice(prefix.length)
    const [head, ...tail] = rest.split('/')
    if (head === undefined || head === '') {
      continue
    }
    if (head.startsWith('.') && !showHidden) {
      continue
    }
    const isDir = tail.length > 0
    names.set(head, { name: head, isDir, path: `${prefix}${head}` })
  }
  return [...names.values()].sort((a, b) => a.name.localeCompare(b.name))
}

const entryLabel = (entry: Entry): string =>
  entry.isDir ? `${entry.name}/` : entry.name

// Markdown file or directory → page of the site.
export const sitePathFor = (
  fs: FileSystem,
  path: string,
): Option.Option<string> => {
  const candidate = isDirectory(fs, path)
    ? path
    : path.replace(/\.md$/, '').replace(/^\/(index|\.)?$/, '/')
  const page = candidate === '/index' ? '/' : candidate
  return Array.contains(ALL_PATHS, page) ? Option.some(page) : Option.none()
}

// COMMANDS

type Context = Readonly<{
  session: TerminalSession
  args: ReadonlyArray<string>
  language: Language
  fs: FileSystem
}>

type Result = Readonly<{
  lines: ReadonlyArray<TerminalLine>
  cwd?: string
  effect?: TerminalEffect
  clear?: boolean
}>

type CommandSpec = Readonly<{
  summary: (language: Language) => string
  run: (context: Context) => Result
}>

const flagsAndPaths = (
  args: ReadonlyArray<string>,
): Readonly<{ flags: string; paths: ReadonlyArray<string> }> => ({
  flags: pipe(
    args,
    Array.filter(arg => arg.startsWith('-')),
    Array.map(arg => arg.slice(1)),
    Array.join(''),
  ),
  paths: Array.filter(args, arg => !arg.startsWith('-')),
})

const notFound = (command: string, arg: string, language: Language) =>
  err(
    `${command}: ${arg}: ${t(language, 'Aucun fichier ou dossier de ce nom', 'No such file or directory')}`,
  )

const readFile = (
  command: string,
  { session, args, language, fs }: Context,
  render: (content: string) => ReadonlyArray<TerminalLine>,
): Result => {
  const { paths } = flagsAndPaths(args)
  if (paths.length === 0) {
    return {
      lines: [
        err(
          `${command}: ${t(language, 'nom de fichier manquant', 'missing file operand')}`,
        ),
      ],
    }
  }
  return {
    lines: Array.flatMap(paths, arg => {
      const path = resolvePath(session.cwd, arg)
      if (isDirectory(fs, path)) {
        return [
          err(
            `${command}: ${arg}: ${t(language, 'Est un dossier', 'Is a directory')}`,
          ),
        ]
      }
      return pipe(
        Option.fromNullishOr(fs.get(path)),
        Option.match({
          onNone: () => [notFound(command, arg, language)],
          onSome: render,
        }),
      )
    }),
  }
}

const textLines = (content: string): ReadonlyArray<TerminalLine> =>
  Array.map(content.replace(/\n$/, '').split('\n'), out)

const NEOFETCH_LOGO = [
  ' _              ',
  '| |__           ',
  "| '_ \\          ",
  '| | | |  _____  ',
  '|_| |_| |_____| ',
]

const COMMANDS: Readonly<Record<string, CommandSpec>> = {
  help: {
    summary: language =>
      t(language, 'liste des commandes', 'list the commands'),
    run: ({ language }) => ({
      lines: [
        out(t(language, 'Commandes disponibles :', 'Available commands:')),
        ...pipe(
          Object.entries(COMMANDS),
          Array.filter(([name]) => !HIDDEN_COMMANDS.includes(name)),
          Array.map(([name, spec]) =>
            out(`  ${name.padEnd(10)} ${spec.summary(language)}`),
          ),
        ),
        muted(
          t(
            language,
            'Astuces : Tab complète, ↑/↓ parcourent l’historique, Ctrl+C annule, Ctrl+L efface.',
            'Tips: Tab completes, ↑/↓ browse the history, Ctrl+C cancels, Ctrl+L clears.',
          ),
        ),
      ],
    }),
  },
  man: {
    summary: language =>
      t(language, 'aide d’une commande', 'help for a command'),
    run: ({ args, language }) =>
      pipe(
        Array.head(args),
        Option.flatMap(name =>
          Option.map(
            Option.fromNullishOr(entryOf(COMMANDS, name)),
            spec => `${name} — ${spec.summary(language)}`,
          ),
        ),
        Option.match({
          onNone: () => ({
            lines: [
              err(
                t(
                  language,
                  'Quelle page de manuel voulez-vous ? (ex. `man cat`)',
                  'What manual page do you want? (e.g. `man cat`)',
                ),
              ),
            ],
          }),
          onSome: text => ({ lines: [out(text)] }),
        }),
      ),
  },
  ls: {
    summary: language =>
      t(language, 'liste les fichiers (-l, -a)', 'list files (-l, -a)'),
    run: ({ session, args, language, fs }) => {
      const { flags, paths } = flagsAndPaths(args)
      const target = resolvePath(session.cwd, paths[0] ?? '.')
      if (!isDirectory(fs, target)) {
        return fs.has(target)
          ? { lines: [out(paths[0] ?? target)] }
          : { lines: [notFound('ls', paths[0] ?? target, language)] }
      }
      const entries = entriesOf(fs, target, flags.includes('a'))
      return flags.includes('l')
        ? {
            lines: Array.map(entries, entry =>
              out(
                `${entry.isDir ? 'drwxr-xr-x' : '-rw-r--r--'}  ${USER}  ${String(
                  entry.isDir
                    ? 4096
                    : new TextEncoder().encode(fs.get(entry.path) ?? '').length,
                ).padStart(6)}  ${entryLabel(entry)}`,
              ),
            ),
          }
        : { lines: [out(Array.join(Array.map(entries, entryLabel), '  '))] }
    },
  },
  tree: {
    summary: language => t(language, 'arborescence des fichiers', 'file tree'),
    run: ({ session, fs }) => {
      const walk = (
        dir: string,
        indent: string,
      ): ReadonlyArray<TerminalLine> => {
        const entries = entriesOf(fs, dir, false)
        return Array.flatMap(entries, (entry, index) => {
          const isLast = index === entries.length - 1
          const branch = `${indent}${isLast ? '└── ' : '├── '}${entryLabel(entry)}`
          return entry.isDir
            ? [
                out(branch),
                ...walk(entry.path, `${indent}${isLast ? '    ' : '│   '}`),
              ]
            : [out(branch)]
        })
      }
      return { lines: [out(displayCwd(session.cwd)), ...walk(session.cwd, '')] }
    },
  },
  cd: {
    summary: language => t(language, 'change de dossier', 'change directory'),
    run: ({ session, args, language, fs }) => {
      const target = resolvePath(session.cwd, args[0] ?? '~')
      return isDirectory(fs, target)
        ? { lines: [], cwd: target }
        : fs.has(target)
          ? {
              lines: [
                err(
                  `cd: ${args[0] ?? ''}: ${t(language, 'N’est pas un dossier', 'Not a directory')}`,
                ),
              ],
            }
          : { lines: [notFound('cd', args[0] ?? '', language)] }
    },
  },
  pwd: {
    summary: language =>
      t(language, 'affiche le dossier courant', 'print working directory'),
    run: ({ session }) => ({
      lines: [out(`/home/${USER}${session.cwd === '/' ? '' : session.cwd}`)],
    }),
  },
  cat: {
    summary: language => t(language, 'affiche un fichier', 'print a file'),
    run: context => readFile('cat', context, textLines),
  },
  less: {
    summary: language =>
      t(
        language,
        'comme cat (pas de pagination ici)',
        'like cat (no paging here)',
      ),
    run: context => readFile('less', context, textLines),
  },
  head: {
    summary: language =>
      t(language, 'premières lignes (-n N)', 'first lines (-n N)'),
    run: context => {
      const nIndex = context.args.indexOf('-n')
      const countArg = nIndex === -1 ? undefined : context.args[nIndex + 1]
      // `head -n file.md` (no number): keep the file, default to 10 lines.
      const hasCount = countArg !== undefined && /^\d+$/.test(countArg)
      const count = hasCount ? globalThis.Number(countArg) : 10
      const args =
        nIndex === -1
          ? context.args
          : context.args.filter(
              (_, index) =>
                index !== nIndex && !(hasCount && index === nIndex + 1),
            )
      return readFile('head', { ...context, args }, content =>
        Array.take(textLines(content), count > 0 ? count : 10),
      )
    },
  },
  grep: {
    summary: language =>
      t(language, 'cherche un mot dans les fichiers', 'search the files'),
    run: ({ session, args, language, fs }) => {
      const [pattern, file] = flagsAndPaths(args).paths
      if (pattern === undefined || pattern === '') {
        return {
          lines: [
            err(
              t(
                language,
                'usage : grep <mot> [fichier]',
                'usage: grep <word> [file]',
              ),
            ),
          ],
        }
      }
      const target =
        file === undefined ? undefined : resolvePath(session.cwd, file)
      if (target !== undefined && !fs.has(target)) {
        return {
          lines: [
            isDirectory(fs, target)
              ? err(`grep: ${file}: Is a directory`)
              : notFound('grep', file ?? '', language),
          ],
        }
      }
      const needle = pattern.toLowerCase()
      const files =
        target === undefined
          ? [...fs.keys()].filter(path => !path.startsWith('/.'))
          : [target]
      const matches = Array.flatMap(files, path =>
        pipe(
          (fs.get(path) ?? '').split('\n'),
          Array.filter(text => text.toLowerCase().includes(needle)),
          Array.map(text => out(`${path.slice(1)}: ${text.trim()}`)),
        ),
      )
      return {
        lines:
          matches.length === 0
            ? [muted(t(language, '(aucun résultat)', '(no match)'))]
            : [
                ...Array.take(matches, 40),
                ...(matches.length > 40
                  ? [
                      muted(
                        `… ${matches.length - 40} ${t(language, 'autres', 'more')}`,
                      ),
                    ]
                  : []),
              ],
      }
    },
  },
  open: {
    summary: language =>
      t(language, 'ouvre la page sur le site', 'open the page on the site'),
    run: ({ session, args, language, fs }) => {
      const arg = args[0] ?? '.'
      return pipe(
        sitePathFor(fs, resolvePath(session.cwd, arg)),
        Option.match({
          onNone: () => ({
            lines: [
              err(
                `open: ${arg}: ${t(language, 'aucune page correspondante', 'no matching page')}`,
              ),
            ],
          }),
          onSome: path => ({
            lines: [muted(`→ ${path}`)],
            effect: navigate(path),
          }),
        }),
      )
    },
  },
  whoami: {
    summary: language => t(language, 'qui êtes-vous ?', 'who are you?'),
    run: ({ language }) => ({
      lines: [
        out(USER),
        muted(
          t(
            language,
            '(un visiteur curieux, visiblement)',
            '(a curious visitor, apparently)',
          ),
        ),
      ],
    }),
  },
  neofetch: {
    summary: language => t(language, 'infos système', 'system information'),
    run: ({ language }) => {
      const info = [
        `${USER}@${HOST}`,
        '-----------------',
        `${t(language, 'Auteur', 'Author')}: ${IDENTITY.name}`,
        `${t(language, 'Rôle', 'Role')}: ${localize(language, IDENTITY.headline)}`,
        `Stack: ${pipe(
          TECHNOLOGIES,
          Array.take(5),
          Array.map(item => item.name),
          Array.join(', '),
        )}…`,
        `Shell: hsh 1.0 (hafeed shell)`,
        `Uptime: ${t(language, 'depuis le premier café', 'since the first coffee')}`,
        `Contact: ${IDENTITY.email}`,
      ]
      return {
        lines: Array.makeBy(
          Math.max(NEOFETCH_LOGO.length, info.length),
          index =>
            art(
              `${NEOFETCH_LOGO[index] ?? ' '.repeat(16)}  ${info[index] ?? ''}`,
            ),
        ),
      }
    },
  },
  echo: {
    summary: language => t(language, 'affiche un texte', 'print text'),
    run: ({ args }) => ({ lines: [out(Array.join(args, ' '))] }),
  },
  history: {
    summary: language =>
      t(language, 'commandes déjà tapées', 'previous commands'),
    run: ({ session }) => ({
      lines: Array.map(session.history, (entry, index) =>
        out(`${String(index + 1).padStart(4)}  ${entry}`),
      ),
    }),
  },
  clear: {
    summary: language => t(language, 'efface l’écran', 'clear the screen'),
    run: () => ({ lines: [], clear: true }),
  },
  theme: {
    summary: language =>
      t(language, 'bascule clair / sombre', 'toggle light / dark'),
    run: ({ language }) => ({
      lines: [muted(t(language, 'Thème basculé.', 'Theme toggled.'))],
      effect: { _tag: 'ToggleTheme' },
    }),
  },
  lang: {
    summary: language =>
      t(language, 'bascule français / anglais', 'toggle French / English'),
    run: ({ language }) => ({
      lines: [
        muted(t(language, 'Switching to English.', 'Passage en français.')),
      ],
      effect: { _tag: 'ToggleLanguage' },
    }),
  },
  contact: {
    summary: language => t(language, 'écrire un e-mail', 'send an email'),
    run: () => ({
      lines: [muted(`mailto:${IDENTITY.email}`)],
      effect: { _tag: 'OpenMail' },
    }),
  },
  exit: {
    summary: language =>
      t(language, 'quitte le terminal', 'leave the terminal'),
    run: () => ({ lines: [], effect: { _tag: 'Close' } }),
  },
  // Hidden jokes (not listed by `help`).
  sudo: {
    summary: () => '',
    run: ({ language }) => ({
      lines: [
        err(
          t(
            language,
            `${USER} n’est pas dans le fichier sudoers. Cet incident sera signalé.`,
            `${USER} is not in the sudoers file. This incident will be reported.`,
          ),
        ),
      ],
    }),
  },
  rm: {
    summary: () => '',
    run: ({ language }) => ({
      lines: [
        err(
          t(
            language,
            'rm: système de fichiers en lecture seule. Bien essayé.',
            'rm: read-only file system. Nice try.',
          ),
        ),
      ],
    }),
  },
  vim: {
    summary: () => '',
    run: ({ language }) => ({
      lines: [
        out(
          t(
            language,
            'Pour quitter vim, tapez :q! — ah, on n’est pas dans vim. Ouf.',
            'To exit vim, type :q! — oh wait, this isn’t vim. Phew.',
          ),
        ),
      ],
    }),
  },
  coffee: {
    summary: () => '',
    run: () => ({ lines: [out("418 I'm a teapot ☕")] }),
  },
  cowsay: {
    summary: () => '',
    run: ({ args, language }) => ({
      lines: Array.map(
        cowsay(
          args.length === 0
            ? t(
                language,
                'Meuh. Un produit à lancer ? Tapez `contact`.',
                'Moo. A product to launch? Type `contact`.',
              )
            : Array.join(args, ' '),
        ),
        art,
      ),
    }),
  },
}

// The classic cowsay: the message in a speech bubble, wrapped at 40 columns.
export const cowsay = (message: string): ReadonlyArray<string> => {
  const words = message.split(/\s+/).filter(word => word !== '')
  const wrapped: Array<string> = []
  for (const word of words) {
    const last = wrapped[wrapped.length - 1]
    if (last !== undefined && `${last} ${word}`.length <= 40) {
      wrapped[wrapped.length - 1] = `${last} ${word}`
    } else {
      wrapped.push(word)
    }
  }
  const lines = wrapped.length === 0 ? [''] : wrapped
  const width = Math.max(...lines.map(text => text.length))
  const bubble =
    lines.length === 1
      ? [`< ${(lines[0] ?? '').padEnd(width)} >`]
      : lines.map((text, index) => {
          const [left, right] =
            index === 0
              ? ['/', '\\']
              : index === lines.length - 1
                ? ['\\', '/']
                : ['|', '|']
          return `${left} ${text.padEnd(width)} ${right}`
        })
  return [
    ` ${'_'.repeat(width + 2)}`,
    ...bubble,
    ` ${'-'.repeat(width + 2)}`,
    '        \\   ^__^',
    '         \\  (oo)\\_______',
    '            (__)\\       )\\/\\',
    '                ||----w |',
    '                ||     ||',
  ]
}

const HIDDEN_COMMANDS: ReadonlyArray<string> = [
  'sudo',
  'rm',
  'vim',
  'coffee',
  'cowsay',
]

const ALIASES: Readonly<Record<string, string>> = {
  ll: 'ls',
  dir: 'ls',
  quit: 'exit',
  logout: 'exit',
  vi: 'vim',
  nano: 'vim',
  emacs: 'vim',
  '?': 'help',
}

export const COMMAND_NAMES: ReadonlyArray<string> = Object.keys(COMMANDS)

// Damerau-Levenshtein distance (a swap of two letters counts as one edit,
// so `cta` suggests `cat`), for "did you mean…?" suggestions.
const distance = (a: string, b: string): number => {
  const rows = Array.makeBy(a.length + 1, i =>
    Array.makeBy(b.length + 1, j => (i === 0 ? j : j === 0 ? i : 0)),
  )
  const at = (i: number, j: number): number => rows[i]?.[j] ?? 0
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(
        at(i - 1, j) + 1,
        at(i, j - 1) + 1,
        at(i - 1, j - 1) + cost,
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, at(i - 2, j - 2) + 1)
      }
      const row = rows[i]
      if (row !== undefined) {
        row[j] = best
      }
    }
  }
  return at(a.length, b.length)
}

export const suggest = (name: string): Option.Option<string> =>
  pipe(
    COMMAND_NAMES,
    Array.filter(candidate => !HIDDEN_COMMANDS.includes(candidate)),
    Array.map(candidate => ({ candidate, score: distance(name, candidate) })),
    Array.filter(({ score }) => score <= 2),
    Array.reduce(
      Option.none<{ candidate: string; score: number }>(),
      (best, next) =>
        Option.match(best, {
          onNone: () => Option.some(next),
          onSome: current =>
            next.score < current.score ? Option.some(next) : best,
        }),
    ),
    Option.map(({ candidate }) => candidate),
  )

const tokenize = (input: string): ReadonlyArray<string> =>
  input
    .trim()
    .split(/\s+/)
    .filter(token => token !== '')

export type RunResult = Readonly<{
  session: TerminalSession
  effect: TerminalEffect
}>

export const runCommand = (
  session: TerminalSession,
  input: string,
  language: Language,
): RunResult => {
  const echoed = line('Prompt', `${promptText(session.cwd)} ${input}`)
  const history =
    input.trim() === '' ? session.history : [...session.history, input.trim()]
  const base: TerminalSession = {
    ...session,
    input: '',
    history,
    historyIndex: history.length,
    draft: '',
  }
  const [rawName, ...args] = tokenize(input)
  if (rawName === undefined) {
    return {
      session: { ...base, lines: [...session.lines, echoed] },
      effect: NONE,
    }
  }
  const name = entryOf(ALIASES, rawName) ?? rawName
  const spec = entryOf(COMMANDS, name)
  const fs = buildFileSystem(language)
  const result: Result =
    spec === undefined
      ? {
          lines: [
            err(`hsh: command not found: ${rawName}`),
            ...Option.match(suggest(rawName), {
              onNone: () => [],
              onSome: candidate => [
                muted(
                  t(
                    language,
                    `Vouliez-vous dire \`${candidate}\` ?`,
                    `Did you mean \`${candidate}\`?`,
                  ),
                ),
              ],
            }),
          ],
        }
      : spec.run({
          session,
          args: name === 'ls' && rawName === 'll' ? ['-l', ...args] : args,
          language,
          fs,
        })
  return {
    session: {
      ...base,
      cwd: result.cwd ?? session.cwd,
      lines: result.clear ? [] : [...session.lines, echoed, ...result.lines],
    },
    effect: result.effect ?? NONE,
  }
}

// TAB COMPLETION

const commonPrefix = (values: ReadonlyArray<string>): string =>
  values.reduce((prefix, value) => {
    let index = 0
    while (index < prefix.length && prefix[index] === value[index]) {
      index += 1
    }
    return prefix.slice(0, index)
  }, values[0] ?? '')

export const complete = (
  session: TerminalSession,
  language: Language,
): TerminalSession => {
  const input = session.input
  const tokens = input.trimStart().split(/\s+/)
  const current = tokens[tokens.length - 1] ?? ''
  const before = input.slice(0, input.length - current.length)
  const isCommand = tokens.length <= 1

  const candidates: ReadonlyArray<string> = isCommand
    ? Array.filter(
        COMMAND_NAMES,
        name => !HIDDEN_COMMANDS.includes(name) && name.startsWith(current),
      )
    : (() => {
        const slash = current.lastIndexOf('/')
        const dirPart = slash === -1 ? '' : current.slice(0, slash + 1)
        const namePart = current.slice(slash + 1)
        const dir = resolvePath(session.cwd, dirPart === '' ? '.' : dirPart)
        return pipe(
          entriesOf(buildFileSystem(language), dir, namePart.startsWith('.')),
          Array.filter(entry => entry.name.startsWith(namePart)),
          Array.map(entry => `${dirPart}${entryLabel(entry)}`),
        )
      })()

  if (candidates.length === 0) {
    return session
  }
  if (candidates.length === 1) {
    const only = candidates[0] ?? ''
    return {
      ...session,
      input: `${before}${only}${only.endsWith('/') ? '' : ' '}`,
    }
  }
  const prefix = commonPrefix(candidates)
  return {
    ...session,
    input: `${before}${prefix.length > current.length ? prefix : current}`,
    lines: [
      ...session.lines,
      line('Prompt', `${promptText(session.cwd)} ${input}`),
      out(
        Array.join(
          Array.map(candidates, candidate =>
            candidate.slice(
              candidate.lastIndexOf('/', candidate.length - 2) + 1,
            ),
          ),
          '  ',
        ),
      ),
    ],
  }
}

// HISTORY

export const browseHistory = (
  session: TerminalSession,
  direction: 'Previous' | 'Next',
): TerminalSession => {
  const index = Math.min(
    session.history.length,
    Math.max(0, session.historyIndex + (direction === 'Previous' ? -1 : 1)),
  )
  if (index === session.historyIndex) {
    return session
  }
  const draft =
    session.historyIndex === session.history.length
      ? session.input
      : session.draft
  return {
    ...session,
    historyIndex: index,
    draft,
    input: session.history[index] ?? draft,
  }
}

// Ctrl+C: drop the current line, as a shell does.
export const interrupt = (session: TerminalSession): TerminalSession => ({
  ...session,
  input: '',
  historyIndex: session.history.length,
  draft: '',
  lines: [
    ...session.lines,
    line('Prompt', `${promptText(session.cwd)} ${session.input}^C`),
  ],
})

// Konami code: ↑ ↑ ↓ ↓ ← → ← → B A.
export const KONAMI_SEQUENCE: ReadonlyArray<string> = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
]

// Next position in the Konami sequence after `key` (10 = complete).
export const konamiStep = (step: number, key: string): number => {
  const normalized = key.length === 1 ? key.toLowerCase() : key
  // ↑ ↑ ↑ ↓ … still counts: an extra ↑ after the first two keeps step 2.
  return KONAMI_SEQUENCE[step] === normalized
    ? step + 1
    : step === 2 && normalized === KONAMI_SEQUENCE[0]
      ? 2
      : KONAMI_SEQUENCE[0] === normalized
        ? 1
        : 0
}
