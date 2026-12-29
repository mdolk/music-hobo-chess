import test from "node:test";
import assert from "node:assert/strict";
import {
  CLAIM_STATES,
  PLAY_STATES,
  QUESTION_STATES,
  canChallenge,
  canPickNewQuestion,
  createGame,
  markAnswered,
  replaceWithChallenge,
  replaceWithUnusedQuestion,
  setClaimState
} from "../site/js/game.js";

function categories(count = 5, questionCount = 7) {
  return Array.from({ length: count }, (_, categoryIndex) => ({
    categoryId: `category-${categoryIndex}`,
    title: `Category ${categoryIndex}`,
    questions: Array.from({ length: questionCount }, (_, questionIndex) => ({
      id: `question-${questionIndex}`,
      question: `Question ${questionIndex}`,
      answer: "Answer",
      choices: ["Answer", "B", "C", "D", "E"]
    }))
  }));
}

const predictableRandom = () => 0;

test("a game chooses five categories and places five unique tiles per row", () => {
  const game = createGame(categories(8), predictableRandom);
  assert.equal(game.rows.length, 5);
  for (const row of game.rows) {
    assert.equal(row.slots.length, 5);
    assert.equal(new Set(row.slots.map((tile) => tile.id)).size, 5);
    assert.ok(row.slots.every((tile) => tile.playState === PLAY_STATES.PLACED));
    assert.ok(row.slots.every((tile) => tile.claimState === CLAIM_STATES.UNCLAIMED));
    assert.ok(row.slots.every((tile) => tile.questionState === QUESTION_STATES.UNANSWERED));
    assert.ok(row.inventory.slice(5).every((tile) => tile.playState === PLAY_STATES.UNUSED));
  }
});

test("game creation rejects fewer than five categories or questions", () => {
  assert.throws(() => createGame(categories(4)), /At least five/);
  const tooShort = categories();
  tooShort[0].questions = tooShort[0].questions.slice(0, 4);
  assert.throws(() => createGame(tooShort), /needs at least five/);
});

test("claim and answer updates validate and store state", () => {
  const tile = createGame(categories(), predictableRandom).rows[0].slots[0];
  setClaimState(tile, CLAIM_STATES.BLUE_CLAIM);
  markAnswered(tile, "Answer");
  assert.equal(tile.claimState, CLAIM_STATES.BLUE_CLAIM);
  assert.equal(tile.questionState, QUESTION_STATES.ANSWERED);
  assert.equal(tile.selectedChoice, "Answer");
  assert.throws(() => setClaimState(tile, "INVALID"), /Unknown claim state/);
});

test("challenge replaces a claimed answered tile and preserves its claim", () => {
  const row = createGame(categories(), predictableRandom).rows[0];
  const current = row.slots[2];
  setClaimState(current, CLAIM_STATES.RED_CLAIM);
  markAnswered(current);

  assert.equal(canChallenge(row, current), true);
  const replacement = replaceWithChallenge(row, 2, predictableRandom);
  assert.equal(row.slots[2], replacement);
  assert.equal(replacement.playState, PLAY_STATES.PLACED);
  assert.equal(replacement.claimState, CLAIM_STATES.RED_CLAIM);
  assert.equal(current.playState, PLAY_STATES.DISCARDED);
  assert.equal(replacement.questionState, QUESTION_STATES.UNANSWERED);
});

test("locked claims and unanswered questions cannot challenge", () => {
  const row = createGame(categories(), predictableRandom).rows[0];
  const tile = row.slots[0];
  setClaimState(tile, CLAIM_STATES.BLUE_LOCK);
  markAnswered(tile);
  assert.equal(canChallenge(row, tile), false);
  setClaimState(tile, CLAIM_STATES.BLUE_CLAIM);
  tile.questionState = QUESTION_STATES.UNANSWERED;
  assert.equal(replaceWithChallenge(row, 0, predictableRandom), null);
});

test("challenge is unavailable after a category has no unused tiles", () => {
  const row = createGame(categories(), predictableRandom).rows[0];
  const tile = row.slots[0];
  setClaimState(tile, CLAIM_STATES.BLUE_CLAIM);
  markAnswered(tile);
  for (const candidate of row.inventory) {
    if (candidate.playState === PLAY_STATES.UNUSED) candidate.playState = PLAY_STATES.DISCARDED;
  }
  assert.equal(canChallenge(row, tile), false);
  assert.equal(replaceWithChallenge(row, 0), null);
});

test("an unclaimed tile can be replaced by a random unused question", () => {
  const row = createGame(categories(), predictableRandom).rows[0];
  const current = row.slots[2];
  const firstUnused = row.inventory.find((candidate) => candidate.playState === PLAY_STATES.UNUSED);

  assert.equal(canPickNewQuestion(row, current), true);
  const replacement = replaceWithUnusedQuestion(row, 2, predictableRandom);

  assert.equal(replacement, firstUnused);
  assert.equal(row.slots[2], replacement);
  assert.equal(current.playState, PLAY_STATES.DISCARDED);
  assert.equal(replacement.playState, PLAY_STATES.PLACED);
  assert.equal(replacement.claimState, CLAIM_STATES.UNCLAIMED);
  assert.equal(replacement.questionState, QUESTION_STATES.UNANSWERED);
  assert.equal(replacement.selectedChoice, null);
  assert.equal(canPickNewQuestion(row, replacement), true);
});

test("picking a new question is unavailable for claimed tiles or an exhausted category", () => {
  const row = createGame(categories(), predictableRandom).rows[0];
  const tile = row.slots[0];
  setClaimState(tile, CLAIM_STATES.BLUE_CLAIM);
  assert.equal(canPickNewQuestion(row, tile), false);
  assert.equal(replaceWithUnusedQuestion(row, 0), null);

  setClaimState(tile, CLAIM_STATES.UNCLAIMED);
  for (const candidate of row.inventory) {
    if (candidate.playState === PLAY_STATES.UNUSED) candidate.playState = PLAY_STATES.DISCARDED;
  }
  assert.equal(canPickNewQuestion(row, tile), false);
  assert.equal(replaceWithUnusedQuestion(row, 0), null);
});
