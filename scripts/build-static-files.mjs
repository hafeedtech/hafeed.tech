// Writes the static files derived from the site content into dist/client:
// the Markdown version of every page, llms.txt and llms-full.txt
// (src/markdown.ts), sitemap.xml and robots.txt (src/seo.ts). Then moves each
// prerendered page from <path>.html to <path>/index.html, so that /expertise
// is served without a redirect and next to /expertise.md.
// Vite's SSR loader resolves the project's extensionless TypeScript imports.

import { existsSync } from 'node:fs'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'dist', 'client')

// Only Vite's module loader is needed: without vite.config.ts, no plugin
// starts (the DevTools server would keep this script alive) and the modules
// loaded here need none of the app's `define`s.
const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false },
})

try {
  const { markdownFiles } = await server.ssrLoadModule('/src/markdown.ts')
  const { sitemapXml, robotsTxt } = await server.ssrLoadModule('/src/seo.ts')
  const { ALL_PATHS } = await server.ssrLoadModule('/src/route.ts')

  const files = [
    ...markdownFiles(),
    { path: '/sitemap.xml', content: sitemapXml() },
    { path: '/robots.txt', content: robotsTxt() },
  ]

  for (const file of files) {
    const target = join(outDir, file.path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, file.content, 'utf8')
    console.log(`  generated ${file.path}`)
  }

  // The Vite plugin writes / to index.html and every other page to
  // <path>.html. A second run (no new vite build) finds them already moved.
  for (const path of ALL_PATHS) {
    if (path === '/') {
      continue
    }
    const prerendered = join(outDir, `${path}.html`)
    const target = join(outDir, path, 'index.html')
    if (existsSync(prerendered)) {
      await mkdir(dirname(target), { recursive: true })
      await rename(prerendered, target)
      console.log(`  moved ${path}.html to ${path}/index.html`)
    } else if (!existsSync(target)) {
      throw new Error(`Page ${path} missing: run \`vite build\` first.`)
    }
  }

  // Static hosts serve /404.html for unknown paths. The plugin writes it from
  // the 404 answer to /404 (src/entry.server.ts).
  if (!existsSync(join(outDir, '404.html'))) {
    throw new Error('404 page missing: run `vite build` first.')
  }
} finally {
  await server.close()
}
