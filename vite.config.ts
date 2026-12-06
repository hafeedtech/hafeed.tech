import { plugin as effectUiServer } from 'effect/ui/html/HtmlServerVite'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, sep } from 'node:path'
import { type Plugin, defineConfig } from 'vite'

import { DevToolsVite } from '@effect/ui-devtools/node'
import tailwindcss from '@tailwindcss/vite'

// Text types whose files are UTF-8: without a charset the browser reads them
// as windows-1252 and shows â€™ / Ã©. Production gets the same from public/_headers.
const UTF8_TYPES: ReadonlyArray<readonly [string, string]> = [
  ['.md', 'text/markdown; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.xml', 'application/xml; charset=utf-8'],
]

// Makes `vite preview` behave like the static host: UTF-8 text files, each
// page served from <path>/index.html, and 404.html with a 404 status for
// unknown paths instead of the SPA fallback.
const previewLikeHost = (): Plugin => ({
  name: 'hafeed:preview-like-host',
  configurePreviewServer: server => {
    const outDir = join(server.config.root, 'dist', 'client')
    const isFile = (path: string): boolean =>
      existsSync(path) && statSync(path).isFile()
    server.middlewares.use((request, response, next) => {
      const rawPath = new URL(request.url ?? '/', 'http://localhost').pathname
      const pathname = (() => {
        try {
          return decodeURIComponent(rawPath)
        } catch {
          return rawPath
        }
      })()
      const target = join(outDir, pathname)
      const isInside = target === outDir || target.startsWith(outDir + sep)
      const exists =
        isInside && (isFile(target) || isFile(join(target, 'index.html')))
      const utf8Type = UTF8_TYPES.find(([extension]) =>
        pathname.endsWith(extension),
      )
      if (exists && utf8Type !== undefined) {
        const setHeader = response.setHeader.bind(response)
        response.setHeader = (name, value) =>
          setHeader(
            name,
            name.toLowerCase() === 'content-type' ? utf8Type[1] : value,
          )
      }
      // The Effect UI plugin previews pages as <path>.html; the build moves
      // them to <path>/index.html (scripts/build-static-files.mjs).
      if (!isFile(target) && isInside && isFile(join(target, 'index.html'))) {
        const url = new URL(request.url ?? '/', 'http://localhost')
        request.url = `${url.pathname.replace(/\/$/, '')}/index.html${url.search}`
      }
      const notFoundPage = join(outDir, '404.html')
      const acceptsHtml = (request.headers.accept ?? '').includes('text/html')
      // Missing pages get 404.html; missing assets (other extensions, not
      // asked as HTML) keep Vite's own 404.
      const isAsset =
        pathname.includes('.') && utf8Type === undefined && !acceptsHtml
      if (exists || !isFile(notFoundPage) || isAsset) {
        next()
        return
      }
      response.statusCode = 404
      response.setHeader('Content-Type', 'text/html; charset=utf-8')
      response.end(readFileSync(notFoundPage))
    })
  },
})

export default defineConfig({
  define: {
    __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()),
  },
  plugins: [
    previewLikeHost(),
    tailwindcss(),
    // Prerenders every page of src/entry.server.ts into dist/client, then
    // scripts/build-static-files.mjs moves them to <path>/index.html.
    effectUiServer({
      entry: '/src/entry.server.ts',
      origin: 'https://hafeed.tech',
    }),
    // The inspector overlay and the MCP server (.mcp.json), in `vite dev` only.
    DevToolsVite.plugin(),
  ],
  build: {
    outDir: 'dist/client',
  },
  environments: {
    client: {
      build: {
        // One script and one stylesheet, named after the app as before:
        // dist/client/assets/app-<hash>.js and app-<hash>.css.
        rolldownOptions: {
          output: {
            entryFileNames: 'assets/app-[hash].js',
            chunkFileNames: 'assets/app-[hash].js',
            assetFileNames: 'assets/app-[hash][extname]',
          },
        },
      },
    },
  },
})
