import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { decodeCategory, encodeCategory, validateCategory } from "../scripts/question-format.mjs";

const example = JSON.parse(await readFile(new URL("../scripts/questions/SE/popklassiker.json", import.meta.url), "utf8"));

test("Swedish demo categories validate and have five answer choices per question", async () => {
  const { readdir } = await import("node:fs/promises");
  const files = await readdir(new URL("../scripts/questions/SE/", import.meta.url));
  assert.equal(files.length, 5);
  for (const file of files) {
    const category = JSON.parse(await readFile(new URL(`../scripts/questions/SE/${file}`, import.meta.url), "utf8"));
    assert.equal(validateCategory(category), category);
    assert.ok(category.questions.every((question) => question.choices.length === 5));
  }
});

test("question category XOR/base64 encoding round-trips valid JSON", () => {
  const encoded = encodeCategory(example);
  assert.equal(encoded.encoding, "xor-base64-v1");
  assert.deepEqual(decodeCategory(encoded), example);
  assert.notEqual(encoded.payload, JSON.stringify(example));
});

test("validation catches wrong answer counts and missing correct choice", () => {
  const wrongCount = structuredClone(example);
  wrongCount.questions[0].choices.pop();
  assert.throws(() => validateCategory(wrongCount), /exactly five/);

  const missingCorrectChoice = structuredClone(example);
  missingCorrectChoice.questions[0].choices[0] = "Not the answer";
  assert.throws(() => validateCategory(missingCorrectChoice), /match exactly one choice/);
});

test("validation catches duplicate ids, invalid links, and malformed Spotify URIs", () => {
  const invalid = structuredClone(example);
  invalid.questions[1].id = invalid.questions[0].id;
  invalid.questions[1].spotifyUri = "https://spotify.example/track";
  invalid.questions[1].triviaSourceUrl = "javascript:alert(1)";
  assert.throws(() => validateCategory(invalid), /must be unique|Spotify track URI|HTTPS URL/);
});
