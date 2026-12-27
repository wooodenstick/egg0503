import { build } from "esbuild";
import { mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const out = "dist/assets/";
await mkdir(out + "runtime", { recursive: true });
const files = [
  "methods",
  "risk",
  "simulation",
  "decisions",
  "backtest",
  "demo_engine",
];
const sources = {};
for (const x of files) sources[x] = await readFile(x + ".py", "utf8");
const hash = createHash("sha256").update(JSON.stringify(sources)).digest("hex");
await writeFile(out + "engine.json", JSON.stringify({ hash, sources }));
for (const x of [
  "pyodide.js",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "pyodide-lock.json",
  "python_stdlib.zip",
])
  await copyFile("node_modules/pyodide/" + x, out + "runtime/" + x);
for (const x of ["steel", "clinic", "power", "sealink"])
  await copyFile("public/" + x + ".png", out + x + ".png");
await copyFile("public/mark.svg", out+"mark.svg");
await copyFile("web/demo-worker.js", out + "demo-worker.js");
await build({
  entryPoints: ["web/main.tsx"],
  bundle: true,
  minify: true,
  external: ["/assets/*"],
  outfile: out + "app.js",
  define: { __PAPER_DEMO__: "true" },
});
const css = (await readFile(out + "app.css", "utf8"))
  .replace(/@font-face\{[^}]*\}/g, "")
  .replaceAll("HaasDisplay,", '"Neue Haas Grotesk Display Pro",')
  .replaceAll("Haas,", '"Neue Haas Grotesk Text Pro",');
await writeFile(out + "app.css", css);
await writeFile(
  "dist/index.html",
  (await readFile("public/index.html", "utf8")).replace(
    /<link rel="preload"[^>]+>/g,
    "",
  ),
);
