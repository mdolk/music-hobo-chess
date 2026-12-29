export const XOR_KEY = "music-hobo-chess-demo-v1";
export const QUESTION_SCHEMA_VERSION = 1;

function normalizeText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("sv-SE")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function identityLeaked(questionText, identity) {
  const normalizedIdentity = normalizeText(identity);
  if (!normalizedIdentity || normalizedIdentity.length < 3) return false;
  const normalizedQuestion = ` ${normalizeText(questionText)} `;
  return normalizedQuestion.includes(` ${normalizedIdentity} `);
}

function artistNames(artist) {
  return artist.split(/\s*(?:,|&|\band\b|\bfeat\.?\b|\bwith\b)\s*/i).filter(Boolean);
}

export function validateCategory(category, sourceName = "question category") {
  const errors = [];
  const fail = (message) => errors.push(`${sourceName}: ${message}`);

  if (!category || typeof category !== "object" || Array.isArray(category)) {
    throw new Error(`${sourceName}: expected a JSON object.`);
  }
  if (category.schemaVersion !== QUESTION_SCHEMA_VERSION) fail(`schemaVersion must be ${QUESTION_SCHEMA_VERSION}.`);
  if (typeof category.categoryId !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category.categoryId)) {
    fail("categoryId must be a lowercase, hyphen-separated identifier.");
  }
  if (typeof category.language !== "string" || !/^[A-Z]{2}$/.test(category.language)) {
    fail("language must be a two-letter uppercase code, such as SE.");
  }
  if (typeof category.title !== "string" || !category.title.trim()) fail("title must be a non-empty string.");
  if (!Array.isArray(category.questions) || category.questions.length < 10) {
    fail("questions must contain at least 10 question objects.");
  }

  const ids = new Set();
  const trackUris = new Set();
  for (const [index, question] of (Array.isArray(category.questions) ? category.questions : []).entries()) {
    const label = `questions[${index}]`;
    if (!question || typeof question !== "object" || Array.isArray(question)) {
      fail(`${label} must be an object.`);
      continue;
    }
    for (const field of ["id", "title", "artist", "question", "answer"]) {
      if (typeof question[field] !== "string" || !question[field].trim()) fail(`${label}.${field} must be a non-empty string.`);
    }
    if (category.questionMustHideIdentity === true && typeof question.question === "string") {
      if (typeof question.title === "string" && identityLeaked(question.question, question.title)) {
        fail(`${label}.question must not reveal the song title.`);
      }
      if (typeof question.artist === "string") {
        for (const name of artistNames(question.artist)) {
          if (identityLeaked(question.question, name)) {
            fail(`${label}.question must not reveal the song artist.`);
            break;
          }
        }
      }
    }
    if (typeof question.id === "string") {
      if (ids.has(question.id)) fail(`${label}.id must be unique within its category.`);
      ids.add(question.id);
    }
    if (typeof question.spotifyUri !== "string" || !/^spotify:track:[A-Za-z0-9]{22,23}$/.test(question.spotifyUri)) {
      fail(`${label}.spotifyUri must be a Spotify track URI.`);
    } else {
      if (trackUris.has(question.spotifyUri)) fail(`${label}.spotifyUri must be unique within its category.`);
      trackUris.add(question.spotifyUri);
    }
    if (typeof question.triviaSourceUrl !== "string") {
      fail(`${label}.triviaSourceUrl must be an HTTPS URL.`);
    } else {
      try {
        if (new URL(question.triviaSourceUrl).protocol !== "https:") throw new Error();
      } catch {
        fail(`${label}.triviaSourceUrl must be an HTTPS URL.`);
      }
    }
    if (question.triviaComment !== undefined && typeof question.triviaComment !== "string") {
      fail(`${label}.triviaComment must be a string when present.`);
    }
    if (!Array.isArray(question.choices) || question.choices.length !== 5) {
      fail(`${label}.choices must contain exactly five answer strings.`);
    } else {
      if (question.choices.some((choice) => typeof choice !== "string" || !choice.trim())) {
        fail(`${label}.choices must contain non-empty strings.`);
      }
      if (new Set(question.choices).size !== question.choices.length) {
        fail(`${label}.choices must not contain duplicates.`);
      }
      if (typeof question.answer === "string" && question.choices.filter((choice) => choice === question.answer).length !== 1) {
        fail(`${label}.answer must match exactly one choice.`);
      }
    }
  }

  if (errors.length) throw new Error(errors.join("\n"));
  return category;
}

export function encodeCategory(category) {
  const bytes = new TextEncoder().encode(JSON.stringify(category));
  const key = new TextEncoder().encode(XOR_KEY);
  const encrypted = bytes.map((byte, index) => byte ^ key[index % key.length]);
  return {
    encoding: "xor-base64-v1",
    payload: Buffer.from(encrypted).toString("base64")
  };
}

export function decodeCategory(envelope) {
  if (envelope?.encoding !== "xor-base64-v1" || typeof envelope.payload !== "string") {
    throw new Error("Unsupported question encoding.");
  }
  const encrypted = Buffer.from(envelope.payload, "base64");
  const key = new TextEncoder().encode(XOR_KEY);
  const plain = encrypted.map((byte, index) => byte ^ key[index % key.length]);
  return JSON.parse(new TextDecoder().decode(plain));
}
