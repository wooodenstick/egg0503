import sharp from "sharp";
import { copyFile, mkdir } from "node:fs/promises";
export async function media(out) {
  await mkdir(out + "/fonts", { recursive: true });
  const font = "node_modules/@fontsource-variable/inter-tight/";
  for (const name of [
    "inter-tight-latin-wght-normal.woff2",
    "inter-tight-latin-wght-italic.woff2",
  ]) {
    await copyFile(font + "files/" + name, out + "/fonts/" + name);
  }
  await copyFile(font + "LICENSE", out + "/fonts/Inter-Tight-LICENSE.txt");
  await Promise.all(
    ["steel", "clinic", "power", "sealink"].flatMap((name) =>
      [640, 960, 1536].map((width) =>
        sharp("public/" + name + ".png")
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 80, effort: 4 })
          .toFile(
            out + "/" + name + (width === 1536 ? "" : "-" + width) + ".webp",
          ),
      ),
    ),
  );
}
if (process.argv[2] === "local") await media("public");
