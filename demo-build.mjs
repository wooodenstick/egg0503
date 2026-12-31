import { build } from "esbuild";
import { mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { loadPyodide } from "pyodide";
import { media } from "./build-media.mjs";
import { createRequire } from "node:module";
import React from "react";
import { renderToString } from "react-dom/server";
const out = "dist/assets/";
await mkdir(out, { recursive: true });
const photos = media(out);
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
const worker = await readFile("web/demo-worker.js", "utf8");
const version = createHash("sha256")
  .update(
    hash +
      worker +
      (await readFile("node_modules/pyodide/package.json", "utf8")),
  )
  .digest("hex")
  .slice(0, 16);
const engine = out + "sim-" + version + "/";
await mkdir(engine + "runtime", { recursive: true });
await writeFile(engine + "engine.json", JSON.stringify({ hash, sources }));
await writeFile(engine + "worker.js", worker);
for (const name of [
  "pyodide.js",
  "pyodide.asm.js",
  "pyodide.asm.wasm",
  "pyodide-lock.json",
  "python_stdlib.zip",
])
  await copyFile("node_modules/pyodide/" + name, engine + "runtime/" + name);
await copyFile("public/mark.svg", out + "mark.svg");
const py = await loadPyodide();
for (const [name, source] of Object.entries(sources))
  py.FS.writeFile("/home/pyodide/" + name + ".py", source);
py.runPython(sources.demo_engine);
const seed = py.runPython("json.dumps(state(),allow_nan=False)");
const options = {
  entryPoints: ["web/main.tsx"],
  bundle: true,
  minify: true,
  external: ["/assets/*"],
  define: {
    __PAPER_DEMO__: "true",
    __DEMO_HASH__: JSON.stringify(hash),
    __SEED__: seed,
    __WORKER__: JSON.stringify("/assets/sim-" + version + "/worker.js"),
  },
};
await build({ ...options, outfile: out + "app.js" });
const ssr = await build({
  ...options,
  platform: "node",
  packages: "external",
  format: "cjs",
  write: false,
  loader: { ".css": "empty" },
});
const mod = { exports: {} };
new Function("module", "exports", "require", ssr.outputFiles[0].text)(
  mod,
  mod.exports,
  createRequire(import.meta.url),
);
const front = renderToString(
  React.createElement(mod.exports.FrontPage, { lab: JSON.parse(seed) }),
);
const css = await readFile(out + "app.css", "utf8");
const bundleName =
  "app-" +
  createHash("sha256")
    .update(await readFile(out + "app.js"))
    .digest("hex")
    .slice(0, 16) +
  ".js";
await copyFile(out + "app.js", out + bundleName);
const html = (await readFile("public/index.html", "utf8"))
  .replace("/assets/app.js", "/assets/" + bundleName)
  .replace(
    '<link rel="stylesheet" href="/assets/app.css">',
    () => "<style>" + css + "</style>",
  )
  .replace(
    '<div id="root"></div>',
    () => '<div inert id="root">' + front + "</div>",
  );
// Production ships a sign-in page only. Public assets contain simulation code and fictional inputs.
if (
  process.env.VERCEL ||
  process.env.EGG_GATE === "1" ||
  process.argv.includes("--private")
) {
  const gate = await readFile("web/entry.html", "utf8");
  await writeFile("dist/index.html", gate.replace("__APP__", bundleName));
  await copyFile("web/entry.js", out + "entry.js");
} else await writeFile("dist/index.html", html);
await photos;
