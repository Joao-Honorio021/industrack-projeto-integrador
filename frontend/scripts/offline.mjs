// Package the production module graph into one offline presentation file.
import fs from "node:fs/promises";
import path from "node:path";
import { build } from "vite";
const result = await build({
  build: {
    write: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: { manualChunks: undefined, inlineDynamicImports: true },
    },
  },
  configFile: false,
  esbuild: { jsx: "automatic" },
});
const assets = result.output;
const code = assets.find((x) => x.type === "chunk" && x.isEntry).code;
// Use the compiled Tailwind stylesheet from the regular production build.
const cssName = (await fs.readdir("dist/assets")).find((n) =>
  n.endsWith(".css"),
);
const css = await fs.readFile(path.join("dist/assets", cssName), "utf8");
const html =
  '<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IndusTrack Production</title><style>' +
  css +
  '</style></head><body><div id="root"></div><script type="module">' +
  code.replace(/<\/script/gi, "<\\/script") +
  "</script></body></html>";
await fs.writeFile("../Abrir-demonstracao.html", html);
