import { build } from "esbuild";
import { createHash } from "node:crypto";
import {
  mkdir,
  copyFile,
  writeFile,
  readFile,
  rename,
  rm,
} from "node:fs/promises";
const out = "live-dist/assets/";
await rm("live-dist", { recursive: true, force: true });
await mkdir(out + "fonts", { recursive: true });
const fonts = "node_modules/@fontsource-variable/inter-tight/";
for (const style of ["normal", "italic"]) {
  const f = "inter-tight-latin-wght-" + style + ".woff2";
  await copyFile(fonts + "files/" + f, out + "fonts/" + f);
}
await copyFile(fonts + "LICENSE", out + "fonts/Inter-Tight-LICENSE.txt");
await copyFile("web/entry.js", out + "entry.js");
await copyFile("public/mark.svg", out + "mark.svg");
const { metafile } = await build({
  entryPoints: ["web/live.tsx"],
  bundle: true,
  minify: true,
  external: ["/assets/*"],
  outfile: out + "app.js",
  metafile: true,
});
if (
  Object.keys(metafile.inputs).some(
    (p) => p === "web/main.tsx" || p.includes("pyodide"),
  )
)
  throw Error("Paper build dependency");
const file =
  "app-" +
  createHash("sha256")
    .update(await readFile(out + "app.js"))
    .digest("hex")
    .slice(0, 16) +
  ".js";
await rename(out + "app.js", out + file);
await writeFile(
  "live-dist/index.html",
  (await readFile("web/entry.html", "utf8")).replace("__APP__", file),
);
