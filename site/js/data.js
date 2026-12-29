const XOR_KEY = "music-hobo-chess-demo-v1";

function decodeBase64Xor(payload) {
  const encrypted = Uint8Array.from(atob(payload), (character) => character.charCodeAt(0));
  const key = new TextEncoder().encode(XOR_KEY);
  const plain = encrypted.map((byte, index) => byte ^ key[index % key.length]);
  return new TextDecoder().decode(plain);
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function loadQuestionCategories(language) {
  try {
    const base = new URL(`../questions/${encodeURIComponent(language)}/`, import.meta.url);
    const manifest = await fetchJson(new URL("manifest.json", base));
    if (!Array.isArray(manifest.categories) || manifest.categories.length < 5) {
      throw new Error("Invalid question manifest");
    }

    return await Promise.all(manifest.categories.map(async (entry) => {
      const envelope = await fetchJson(new URL(entry.file, base));
      if (envelope.encoding !== "xor-base64-v1" || typeof envelope.payload !== "string") {
        throw new Error("Unsupported question encoding");
      }
      const category = JSON.parse(decodeBase64Xor(envelope.payload));
      if (category.categoryId !== entry.id || category.language !== language) {
        throw new Error("Question category does not match manifest");
      }
      return category;
    }));
  } catch (error) {
    console.error("Question data could not be loaded", error);
    const failure = new Error("Question data unavailable");
    failure.code = "questions_unavailable";
    throw failure;
  }
}
