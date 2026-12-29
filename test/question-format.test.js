import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { decodeCategory, encodeCategory, validateCategory } from "../scripts/question-format.mjs";

const example = JSON.parse(await readFile(new URL("../scripts/questions/SE/karringjumpa.json", import.meta.url), "utf8"));

test("researched categories validate independently", async () => {
  for (const file of ["eurovision.json", "svenskt-1940-tal.json", "svenskt-1950-tal.json", "svenskt-1960-tal.json", "svenskt-1970-tal.json", "svenskt-1980-tal.json", "svenskt-1990-tal.json", "svenskt-2000-tal.json", "svenskt-2010-tal.json", "svenskt-2020-tal.json", "allsangslatar.json", "sportlatar.json", "hastlatar.json", "karringjumpa.json", "dansbandshits.json", "svenska-melodifestivalen.json", "disney-favoriter.json", "svenska-tv-serier.json"]) {
    const category = JSON.parse(await readFile(new URL(`../scripts/questions/SE/${file}`, import.meta.url), "utf8"));
    assert.equal(validateCategory(category), category);
    assert.ok(category.questions.length >= 10);
    assert.equal(new Set(category.questions.map((question) => question.spotifyUri)).size, category.questions.length);
    assert.equal(category.questionMustHideIdentity, true);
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

test("validation catches duplicate track URIs within a category", () => {
  const duplicateTrack = structuredClone(example);
  duplicateTrack.questions[1].spotifyUri = duplicateTrack.questions[0].spotifyUri;
  assert.throws(() => validateCategory(duplicateTrack), /spotifyUri must be unique/);
});

test("categories can require spoiler-free prompts", () => {
  const category = structuredClone(example);
  category.questionMustHideIdentity = true;
  category.questions.forEach((question, index) => {
    question.question = `Vilket faktum nummer ${index + 1} hör ihop med inspelningen?`;
  });
  category.questions[0].question = `${category.questions[0].title} framförs av en svensk artist?`;
  assert.throws(() => validateCategory(category), /must not reveal the song title/);

  category.questions[0].question = "Vilken nationalitet har gruppen som framför låten?";
  assert.equal(validateCategory(category), category);
});
