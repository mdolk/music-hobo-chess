export const PLAY_STATES = Object.freeze({
  UNUSED: "UNUSED",
  PLACED: "PLACED",
  DISCARDED: "DISCARDED"
});

export const CLAIM_STATES = Object.freeze({
  UNCLAIMED: "UNCLAIMED",
  BLUE_CLAIM: "BLUE_CLAIM",
  RED_CLAIM: "RED_CLAIM",
  BLUE_LOCK: "BLUE_LOCK",
  RED_LOCK: "RED_LOCK"
});

export const QUESTION_STATES = Object.freeze({
  UNANSWERED: "UNANSWERED",
  ANSWERED: "ANSWERED"
});

const shuffle = (items, random) => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
};

export function createGame(categories, random = Math.random) {
  if (!Array.isArray(categories) || categories.length < 5) {
    throw new Error("At least five question categories are required.");
  }

  const selectedCategories = shuffle(categories, random).slice(0, 5);
  const rows = selectedCategories.map((category) => {
    if (!Array.isArray(category.questions) || category.questions.length < 5) {
      throw new Error(`Category ${category.categoryId} needs at least five questions.`);
    }

    const inventory = shuffle(category.questions, random).map((question) => ({
      id: `${category.categoryId}:${question.id}`,
      categoryId: category.categoryId,
      question,
      playState: PLAY_STATES.UNUSED,
      claimState: CLAIM_STATES.UNCLAIMED,
      questionState: QUESTION_STATES.UNANSWERED,
      selectedChoice: null
    }));
    const slots = inventory.slice(0, 5);
    slots.forEach((tile) => {
      tile.playState = PLAY_STATES.PLACED;
    });

    return { category, inventory, slots };
  });

  return { rows };
}

export function setClaimState(tile, claimState) {
  if (!Object.values(CLAIM_STATES).includes(claimState)) {
    throw new Error(`Unknown claim state: ${claimState}`);
  }
  tile.claimState = claimState;
}

export function markAnswered(tile, selectedChoice = null) {
  tile.questionState = QUESTION_STATES.ANSWERED;
  tile.selectedChoice = selectedChoice;
}

export function canChallenge(row, tile) {
  const claimIsChallengeable = [CLAIM_STATES.BLUE_CLAIM, CLAIM_STATES.RED_CLAIM]
    .includes(tile.claimState);
  return tile.questionState === QUESTION_STATES.ANSWERED && claimIsChallengeable && hasUnusedQuestion(row);
}

function hasUnusedQuestion(row) {
  return row?.inventory.some((candidate) => candidate.playState === PLAY_STATES.UNUSED) ?? false;
}

export function canPickNewQuestion(row, tile) {
  return tile?.claimState === CLAIM_STATES.UNCLAIMED && hasUnusedQuestion(row);
}

export function replaceWithChallenge(row, slotIndex, random = Math.random) {
  const currentTile = row.slots[slotIndex];
  if (!currentTile || !canChallenge(row, currentTile)) return null;

  const unusedTiles = row.inventory.filter((tile) => tile.playState === PLAY_STATES.UNUSED);
  const replacement = unusedTiles[Math.floor(random() * unusedTiles.length)];
  currentTile.playState = PLAY_STATES.DISCARDED;
  replacement.playState = PLAY_STATES.PLACED;
  replacement.claimState = currentTile.claimState;
  row.slots[slotIndex] = replacement;
  return replacement;
}

export function replaceWithUnusedQuestion(row, slotIndex, random = Math.random) {
  const currentTile = row?.slots[slotIndex];
  if (!canPickNewQuestion(row, currentTile)) return null;

  const unusedQuestions = row.inventory.filter((tile) => tile.playState === PLAY_STATES.UNUSED);
  const replacement = unusedQuestions[Math.floor(random() * unusedQuestions.length)];
  currentTile.playState = PLAY_STATES.DISCARDED;
  replacement.playState = PLAY_STATES.PLACED;
  replacement.claimState = CLAIM_STATES.UNCLAIMED;
  replacement.questionState = QUESTION_STATES.UNANSWERED;
  replacement.selectedChoice = null;
  row.slots[slotIndex] = replacement;
  return replacement;
}
