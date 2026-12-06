# hafeed.tech

A statically generated [Effect UI](https://effect.website) application
(`effect/ui`, shipped in `effect`).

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
prerenders every path `src/entry.server.ts` lists, all from that one command
(`effect/ui/html/HtmlServerVite`). The server build isn't kept: the site is
static. `scripts/build-static-files.mjs` then moves each page to
`<path>/index.html` and writes the Markdown versions, `llms.txt`,
`sitemap.xml` and `robots.txt`. Publish `dist/client/` on any static host.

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
- Effect UI guides: `node_modules/effect/ai-docs/src/90_ui/`
