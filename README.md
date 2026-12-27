# hafeed.tech

A statically generated [Effect UI](https://effect.website) application
(`effect/ui`, shipped in `effect`), in a [moon](https://moonrepo.dev) monorepo.

```text
apps/web/        the site (moon project `web`)
packages/xor/    the Python code of the article on XOR (MLX, PyTorch), not built
packages/pca/    the Python code of the article on PCA (NumPy), not built
.moon/           moon workspace
wrangler.jsonc   Cloudflare Worker serving apps/web/dist/client
```

Tasks live in each project's `moon.yml`. The scripts of the root
`package.json` are shortcuts: `pnpm build` runs `moon run web:build`. moon
skips a task whose inputs have not changed.

## Getting Started

```bash
pnpm install
pnpm dev
```

`pnpm dev` also serves the Effect UI DevTools: an inspector overlay in the page
and an MCP server at `http://127.0.0.1:4774/mcp` (see `.mcp.json`).

## Building and previewing

```bash
pnpm build
pnpm preview
```

`vite build` builds the client bundle, then the server entry, and
prerenders every path `apps/web/src/entry.server.ts` lists, all from that one command
(`effect/ui/html/HtmlServerVite`). The server build isn't kept: the site is
static. `apps/web/scripts/build-static-files.mjs` then moves each page to
`<path>/index.html` and writes the Markdown versions, `llms.txt`,
`sitemap.xml` and `robots.txt`. Publish `apps/web/dist/client/` on any static
host.

The other tasks: `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm format`.

## Agents

A change is delivered by a small pipeline of agents: a test-first implementer,
one reviewer, a deliverer, and a dependency updater that runs when an update
is due. They are written once, in
`.rulesync/`, and `pnpm agents` generates what each coding tool reads
([rulesync](https://github.com/dyoshikawa/rulesync)). `pnpm agents:check`
says whether the generated files still follow their sources. See the Agents
section of `AGENTS.md`.

## Deployments and hydration

There is no build id, and no environment variable to name a deployment: the
build-id variable the previous framework read is gone, and setting it does
nothing.

Each prerendered page names its own client bundle by content hash
(`/assets/app-<hash>.js`), so a page always hydrates with the client it was
built with. A page cached from an earlier deployment whose bundle is no longer
served stays a static, readable page without its interactions.

The page also carries the Model the server rendered, in
`<script type="application/json" id="state">`. Hydration decodes it with the
app's Model Schema and adopts the server's DOM. Where the client's view stops
matching the server's nodes, it keeps the nodes before that point and builds
the rest fresh.

## Learn More

- [Effect Documentation](https://effect.website)
- Effect UI guides: `apps/web/node_modules/effect/ai-docs/src/90_ui/`
- [moon documentation](https://moonrepo.dev/docs)

## License

Copyright © 2026 Hafid HAFIDI.

The source code of this repository is free software, under the
[GNU Affero General Public License, version 3](./LICENSE) (`AGPL-3.0-only`).
You may use, study, share and modify it. In return, whatever you distribute,
and any modified version you run as a website for others, stays under the same
license, with its source code offered to its users.

The license covers the code, not what the site says or shows:

- the articles (`apps/web/src/articles/`) and the texts of the site
  (`apps/web/src/content.ts`) are their author's writing: all rights reserved;
- the name and the brand hafeed.tech are not licensed;
- the logos in `apps/web/public/logos/` belong to their owners, and are shown
  here only to name them;
- the photos come from Wikimedia Commons, each under its own license, credited
  on the site.
