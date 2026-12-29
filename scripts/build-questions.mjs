import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join, basename } from "node:path";
import { encodeCategory, validateCategory } from "./question-format.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const sourceRoot = join(root, "scripts", "questions");
const outputRoot = join(root, "site", "questions");

for (const language of await readdir(sourceRoot, { withFileTypes: true })) {
  if (!language.isDirectory()) continue;
  const languageSource = join(sourceRoot, language.name);
  const files = (await readdir(languageSource)).filter((file) => file.endsWith(".json")).sort();
  const entries = [];
  const seenIds = new Set();

  for (const file of files) {
    const category = JSON.parse(await readFile(join(languageSource, file), "utf8"));
    validateCategory(category, `${language.name}/${file}`);
    if (category.language !== language.name) {
      throw new Error(`${language.name}/${file}: language does not match its directory.`);
    }
    if (seenIds.has(category.categoryId)) throw new Error(`Duplicate category id: ${category.categoryId}`);
    seenIds.add(category.categoryId);
    if (basename(file, ".json") !== category.categoryId) {
      throw new Error(`${language.name}/${file}: filename must match categoryId.`);
    }

    const outputDirectory = join(outputRoot, language.name);
    await mkdir(outputDirectory, { recursive: true });
    await writeFile(join(outputDirectory, file), `${JSON.stringify(encodeCategory(category), null, 2)}\n`);
    entries.push({ id: category.categoryId, title: category.title, file });
  }

  if (entries.length < 5) throw new Error(`${language.name}: at least five categories are required.`);
  await mkdir(join(outputRoot, language.name), { recursive: true });
  await writeFile(
    join(outputRoot, language.name, "manifest.json"),
    `${JSON.stringify({ language: language.name, categories: entries }, null, 2)}\n`
  );
}
