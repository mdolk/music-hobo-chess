import {
  CLAIM_STATES,
  QUESTION_STATES,
  canChallenge,
  canPickNewQuestion,
  createGame,
  markAnswered,
  replaceWithChallenge,
  replaceWithUnusedQuestion,
  setClaimState
} from "./game.js";
import { loadQuestionCategories } from "./data.js";
import {
  beginSpotifyAuthorization,
  completeSpotifyRedirect,
  disconnectSpotify,
  getAccessToken,
  getStoredClientId,
  hasSpotifySession,
  initializeSpotifyPlayer,
  pausePlayback,
  playTrack,
  seekPlayback,
  storeClientId,
  togglePlayback
} from "./spotify.js";

const app = document.querySelector("#app");
const LANGUAGES = ["SE"];
const PREFERENCES_KEY = "music-hobo-chess.preferences";

function readPreferences() {
  try {
    return JSON.parse(localStorage.getItem(PREFERENCES_KEY) || "{}");
  } catch {
    return {};
  }
}

const appState = {
  screen: "CONFIGURATION",
  uiLanguage: LANGUAGES.includes(readPreferences().uiLanguage) ? readPreferences().uiLanguage : "SE",
  questionLanguage: LANGUAGES.includes(readPreferences().questionLanguage) ? readPreferences().questionLanguage : "SE",
  locale: null,
  categories: [],
  game: null,
  active: null,
  dialogMode: "QUESTION",
  feedback: "",
  error: "",
  playback: { duration: 0, position: 0, paused: true, trackWindow: null, updatedAt: 0 }
};

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[character]));

function text(key, variables = {}) {
  let value = appState.locale?.[key] || key;
  for (const [name, replacement] of Object.entries(variables)) {
    value = value.replaceAll(`{${name}}`, replacement);
  }
  return value;
}

function localeError(error, fallback = "connectionFailed") {
  const code = error?.code;
  return (code && appState.locale?.errors?.[code]) || text(fallback);
}

async function loadLocale(language) {
  const response = await fetch(new URL(`../locales/${encodeURIComponent(language)}.json`, import.meta.url));
  if (!response.ok) throw new Error(`Translation file unavailable: ${language}`);
  appState.locale = await response.json();
  document.documentElement.lang = language.toLowerCase();
  document.title = text("appTitle");
}

function languageOptions(selected) {
  return LANGUAGES.map((language) => `
    <option value="${language}" ${language === selected ? "selected" : ""}>${escapeHtml(appState.locale?.languageName || language)}</option>
  `).join("");
}

function renderConfiguration() {
  appState.screen = "CONFIGURATION";
  app.innerHTML = `
    <section class="setup-card" aria-labelledby="setup-title">
      <div class="brand-mark" aria-hidden="true">♬</div>
      <p class="eyebrow">${escapeHtml(text("appTitle"))}</p>
      <h1 id="setup-title">${escapeHtml(text("configurationTitle"))}</h1>
      <p class="lede">${escapeHtml(text("configurationDescription"))}</p>
      <form id="connect-form" class="setup-form">
        <div class="language-grid">
          <label>${escapeHtml(text("uiLanguage"))}
            <select name="uiLanguage">${languageOptions(appState.uiLanguage)}</select>
          </label>
          <label>${escapeHtml(text("questionLanguage"))}
            <select name="questionLanguage">${languageOptions(appState.questionLanguage)}</select>
          </label>
        </div>
        <label for="client-id">${escapeHtml(text("spotifyClientId"))}</label>
        <input id="client-id" name="clientId" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" required placeholder="${escapeHtml(text("clientIdPlaceholder"))}" value="${escapeHtml(getStoredClientId())}">
        ${appState.error ? `<p class="status-message error-message" role="alert">${escapeHtml(appState.error)}</p>` : ""}
        <p id="connection-status" class="status-message" role="status" aria-live="polite"></p>
        <button class="button button-primary connect-button" type="submit">${escapeHtml(text("connectToSpotify"))}<span aria-hidden="true">↗</span></button>
      </form>
      <aside class="redirect-card">
        <p>${escapeHtml(text("redirectHint"))}</p>
        <div class="copy-row">
          <input id="redirect-uri" aria-label="${escapeHtml(text("redirectUri"))}" type="text" readonly value="${escapeHtml(getRedirectUri())}">
          <button class="button button-secondary" type="button" data-action="copy-redirect">${escapeHtml(text("copy"))}</button>
        </div>
        <a class="text-link" href="https://developer.spotify.com/dashboard" target="_blank" rel="noreferrer">${escapeHtml(text("spotifyDashboard"))} <span aria-hidden="true">↗</span></a>
      </aside>
      <p class="fine-print">${escapeHtml(text("spotifyPremiumRequired"))}</p>
    </section>
  `;

  app.querySelector('[name="uiLanguage"]').addEventListener("change", async (event) => {
    appState.uiLanguage = event.target.value;
    savePreferences();
    await loadLocale(appState.uiLanguage);
    renderConfiguration();
  });
  app.querySelector('[name="questionLanguage"]').addEventListener("change", (event) => {
    appState.questionLanguage = event.target.value;
    savePreferences();
  });
  app.querySelector("#connect-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const clientId = String(form.get("clientId") || "").trim();
    if (!clientId) {
      appState.error = text("clientIdRequired");
      renderConfiguration();
      return;
    }
    appState.uiLanguage = String(form.get("uiLanguage") || "SE");
    appState.questionLanguage = String(form.get("questionLanguage") || "SE");
    savePreferences();
    storeClientId(clientId);
    const button = app.querySelector(".connect-button");
    button.disabled = true;
    button.querySelector("span").textContent = "…";
    app.querySelector("#connection-status").textContent = text("connecting");
    appState.error = "";
    await beginSpotifyAuthorization(clientId, getRedirectUri());
  });
}

function getRedirectUri() {
  return `${window.location.origin}${window.location.pathname}`;
}

function savePreferences() {
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify({
      uiLanguage: appState.uiLanguage,
      questionLanguage: appState.questionLanguage
    }));
  } catch {
    // Language preferences may be temporary when browser storage is unavailable.
  }
}

function claimClass(claimState) {
  return claimState.toLowerCase().replaceAll("_", "-");
}

function claimLabel(claimState) {
  const labels = {
    [CLAIM_STATES.UNCLAIMED]: "claimUnclaimed",
    [CLAIM_STATES.BLUE_CLAIM]: "claimBlueClaim",
    [CLAIM_STATES.RED_CLAIM]: "claimRedClaim",
    [CLAIM_STATES.BLUE_LOCK]: "claimBlueLock",
    [CLAIM_STATES.RED_LOCK]: "claimRedLock"
  };
  return text(labels[claimState]);
}

function claimIcon(claimState, compact = false) {
  const claim = claimState.endsWith("CLAIM");
  if (claim && !compact) return "";
  if (claim) return `<span class="claim-swatch ${claimClass(claimState)} compact" aria-hidden="true"></span>`;
  const icon = claimState === CLAIM_STATES.UNCLAIMED ? "?" : "★";
  return `<span class="claim-icon ${claimClass(claimState)} ${compact ? "compact" : ""}" aria-hidden="true">${icon}</span>`;
}

function renderBoard() {
  appState.screen = "BOARD";
  app.innerHTML = `
    <div class="game-shell">
      <header class="game-header">
        <a class="wordmark" href="#" aria-label="${escapeHtml(text("home"))}"><span class="brand-mark small" aria-hidden="true">♬</span><span>music hobo<br><strong>chess</strong></span></a>
        <div class="game-heading"><p class="eyebrow">${escapeHtml(text("boardEyebrow"))}</p><h1>${escapeHtml(text("boardTitle"))}</h1><p>${escapeHtml(text("boardDescription"))}</p></div>
        <div class="header-actions"><button class="button button-secondary" data-action="new-game">${escapeHtml(text("newGame"))}<span aria-hidden="true">↻</span></button><button class="text-button" data-action="disconnect">${escapeHtml(text("disconnect"))}</button></div>
      </header>
      <div class="board-wrap"><div class="game-board" aria-label="${escapeHtml(text("boardTitle"))}">
        ${appState.game.rows.map((row, rowIndex) => `
          <section class="board-row" aria-label="${escapeHtml(row.category.title)}">
            <h2 class="category-label"><span>${String(rowIndex + 1).padStart(2, "0")}</span>${escapeHtml(row.category.title)}</h2>
            <div class="tile-row">${row.slots.map((tile, slotIndex) => `
              <button class="tile ${claimClass(tile.claimState)}" data-action="open-tile" data-row="${rowIndex}" data-slot="${slotIndex}" aria-label="${escapeHtml(row.category.title)} — ${escapeHtml(claimLabel(tile.claimState))}, ${escapeHtml(text("openTile"))}">
                ${claimIcon(tile.claimState)}<span class="tile-number">${String(slotIndex + 1).padStart(2, "0")}</span>
              </button>
            `).join("")}</div>
          </section>
        `).join("")}
      </div></div>
      <footer class="board-footer"><span><i class="legend-dot blue"></i> ${escapeHtml(text("blueClaim"))}</span><span><i class="legend-dot red"></i> ${escapeHtml(text("redClaim"))}</span><span class="footer-note">${escapeHtml(text("appTitle"))} <span aria-hidden="true">·</span> ${escapeHtml(text("spotifyPlayback"))}</span></footer>
    </div>
    <dialog id="question-dialog" class="question-dialog" aria-labelledby="dialog-question"></dialog>
    <div id="toast" class="toast" role="status" aria-live="polite"></div>
  `;
  app.querySelector(".wordmark").addEventListener("click", (event) => event.preventDefault());
}

function formatTime(milliseconds) {
  const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

function activeTile() {
  if (!appState.active || !appState.game) return null;
  const row = appState.game.rows[appState.active.rowIndex];
  return { row, tile: row?.slots[appState.active.slotIndex] };
}

function renderDialog() {
  const dialog = app.querySelector("#question-dialog");
  const active = activeTile();
  if (!dialog || !active?.tile) return;
  const { row, tile } = active;
  const question = tile.question;
  const albumArt = appState.playback.trackWindow?.current_track?.album?.images?.[0]?.url;
  const isAnswered = tile.questionState === QUESTION_STATES.ANSWERED;
  const challengeAllowed = canChallenge(row, tile);
  const pickQuestionAllowed = canPickNewQuestion(row, tile);
  const { duration, position, paused } = appState.playback;

  dialog.innerHTML = `
    <div class="dialog-topline"><span class="eyebrow dialog-category-title json-text-scroll" tabindex="0">${escapeHtml(row.category.title)}</span><button class="icon-button close-button" data-action="close-dialog" aria-label="${escapeHtml(text("closeDialog"))}" title="${escapeHtml(text("closeDialog"))}">×</button></div>
    <div class="question-claim-row">${claimIcon(tile.claimState, true)}<span>${escapeHtml(claimLabel(tile.claimState))}</span></div>
    <h2 id="dialog-question" class="json-text-scroll" tabindex="0">${escapeHtml(question.question)}</h2>
    ${isAnswered ? `<div class="song-summary"><span class="song-glyph" aria-hidden="true">${albumArt ? `<img src="${escapeHtml(albumArt)}" alt="">` : "♫"}</span><div><p class="eyebrow">${escapeHtml(text("songDetails"))}</p><strong class="song-title json-text-scroll" tabindex="0">${escapeHtml(question.title)}</strong><span class="song-artist json-text-scroll" tabindex="0">${escapeHtml(question.artist)}</span></div></div>` : ""}
    <div class="audio-controls">
      <button class="icon-button playback-button" data-action="toggle-playback" aria-label="${escapeHtml(text(paused ? "play" : "pause"))}" title="${escapeHtml(text(paused ? "play" : "pause"))}">${paused ? "▶" : "Ⅱ"}</button>
      <span class="time-label">${formatTime(position)}</span>
      <input class="progress-slider" data-action="seek" type="range" min="0" max="${Math.max(0, duration)}" value="${Math.min(position, duration)}" aria-label="${escapeHtml(text("trackProgress"))}" ${duration ? "" : "disabled"}>
      <span class="time-label">${formatTime(duration)}</span>
    </div>
    ${appState.error ? `<p class="status-message error-message" role="alert">${escapeHtml(appState.error)}</p>` : ""}
    ${isAnswered ? `
      <section class="answer-card"><p class="eyebrow">${escapeHtml(text("answerHeading"))}</p><p class="answer-text json-text-scroll" tabindex="0">${escapeHtml(question.answer)}</p>${question.triviaComment ? `<p class="trivia-comment json-text-scroll" tabindex="0">${escapeHtml(question.triviaComment)}</p>` : ""}<a class="text-link" href="${escapeHtml(question.triviaSourceUrl)}" target="_blank" rel="noreferrer">${escapeHtml(text("triviaSource"))} <span aria-hidden="true">↗</span></a></section>
      <button class="button button-secondary challenge-button" data-action="challenge" ${challengeAllowed ? "" : "disabled"}>${escapeHtml(text("challenge"))}<span aria-hidden="true">↗</span></button>
    ` : `
      <div class="question-actions"><button class="button button-secondary" data-action="toggle-choices">${escapeHtml(text(appState.dialogMode === "CHOICES" ? "hideChoicesButton" : "choicesButton"))}</button><button class="button button-primary" data-action="reveal-answer">${escapeHtml(text("revealAnswer"))}<span aria-hidden="true">↗</span></button></div>
    `}
    ${appState.dialogMode === "CHOICES" && !isAnswered ? `
      <section class="choices-panel"><p class="eyebrow">${escapeHtml(text("choicesHeading"))}</p><ol class="choice-list">${question.choices.map((choice) => `<li class="choice-item json-text-scroll" tabindex="0">${escapeHtml(choice)}</li>`).join("")}</ol></section>
    ` : ""}
    <section class="claim-controls" aria-label="${escapeHtml(text("claimControls"))}"><button class="claim-button blue" data-action="set-claim" data-claim="BLUE_CLAIM" aria-label="${escapeHtml(text("blueClaim"))}" title="${escapeHtml(text("blueClaim"))}"></button><button class="claim-button blue" data-action="set-claim" data-claim="BLUE_LOCK" aria-label="${escapeHtml(text("blueLock"))}" title="${escapeHtml(text("blueLock"))}">★<span>⌑</span></button><button class="claim-button red" data-action="set-claim" data-claim="RED_CLAIM" aria-label="${escapeHtml(text("redClaim"))}" title="${escapeHtml(text("redClaim"))}"></button><button class="claim-button red" data-action="set-claim" data-claim="RED_LOCK" aria-label="${escapeHtml(text("redLock"))}" title="${escapeHtml(text("redLock"))}">★<span>⌑</span></button>${tile.claimState === CLAIM_STATES.UNCLAIMED ? `<button class="claim-button pick-question" data-action="pick-new-question" aria-label="${escapeHtml(text("pickNewQuestion"))}" title="${escapeHtml(text("pickNewQuestion"))}" ${pickQuestionAllowed ? "" : "disabled"}>↻</button>` : `<button class="claim-button unclaim" data-action="set-claim" data-claim="UNCLAIMED" aria-label="${escapeHtml(text("unclaim"))}" title="${escapeHtml(text("unclaim"))}">×</button>`}</section>
  `;
  if (!dialog.open) dialog.showModal();
}

function showToast(message) {
  const toast = app.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => toast.classList.remove("visible"), 3000);
}

function openTile(rowIndex, slotIndex) {
  const row = appState.game.rows[rowIndex];
  const tile = row?.slots[slotIndex];
  if (!tile) return;
  appState.active = { rowIndex, slotIndex };
  appState.dialogMode = "QUESTION";
  appState.feedback = "";
  appState.error = "";
  appState.playback = { duration: 0, position: 0, paused: true, trackWindow: null, updatedAt: 0 };
  renderDialog();
  if (tile.questionState === QUESTION_STATES.UNANSWERED) {
    appState.error = "";
    app.querySelector("#question-dialog .status-message")?.remove();
    playTrack(tile.question.spotifyUri).catch((error) => {
      appState.error = localeError(error, "playbackError");
      renderDialog();
    });
  } else {
    pausePlayback();
  }
}

async function handleClick(event) {
  const control = event.target.closest("[data-action]");
  if (!control) return;
  const action = control.dataset.action;
  if (action === "open-tile") {
    openTile(Number(control.dataset.row), Number(control.dataset.slot));
    return;
  }
  if (action === "copy-redirect") {
    try {
      await navigator.clipboard.writeText(getRedirectUri());
      control.textContent = text("copied");
      window.setTimeout(() => { if (control.isConnected) control.textContent = text("copy"); }, 1600);
    } catch {
      appState.error = text("copyFailed");
      renderConfiguration();
    }
    return;
  }
  if (action === "new-game") {
    appState.game = createGame(appState.categories);
    renderBoard();
    return;
  }
  if (action === "disconnect") {
    await disconnectSpotify();
    appState.error = "";
    renderConfiguration();
    return;
  }
  if (action === "close-dialog") {
    closeDialog();
    return;
  }
  if (action === "toggle-playback") {
    try {
      await togglePlayback(appState.playback.paused);
    } catch (error) {
      appState.error = localeError(error, "playbackError");
      renderDialog();
    }
    return;
  }
  if (action === "toggle-choices") {
    appState.dialogMode = appState.dialogMode === "CHOICES" ? "QUESTION" : "CHOICES";
    renderDialog();
    return;
  }
  if (action === "reveal-answer") {
    const { tile } = activeTile();
    markAnswered(tile);
    renderDialog();
    return;
  }
  if (action === "challenge") {
    const { row } = activeTile();
    const replacement = replaceWithChallenge(row, appState.active.slotIndex);
    if (!replacement) {
      appState.error = text("challengeUnavailable");
      renderDialog();
      return;
    }
    appState.error = "";
    appState.dialogMode = "QUESTION";
    renderBoard();
    appState.active = { ...appState.active };
    appState.playback = { duration: 0, position: 0, paused: true, trackWindow: null, updatedAt: 0 };
    renderDialog();
    playTrack(replacement.question.spotifyUri).catch((error) => {
      appState.error = localeError(error, "playbackError");
      renderDialog();
    });
    return;
  }
  if (action === "pick-new-question") {
    const { row } = activeTile();
    const replacement = replaceWithUnusedQuestion(row, appState.active.slotIndex);
    if (!replacement) {
      appState.error = text("pickQuestionUnavailable");
      renderDialog();
      return;
    }
    appState.error = "";
    appState.dialogMode = "QUESTION";
    appState.playback = { duration: 0, position: 0, paused: true, trackWindow: null, updatedAt: 0 };
    renderBoard();
    appState.active = { ...appState.active };
    renderDialog();
    playTrack(replacement.question.spotifyUri).catch((error) => {
      appState.error = localeError(error, "playbackError");
      renderDialog();
    });
    return;
  }
  if (action === "set-claim") {
    const { tile } = activeTile();
    setClaimState(tile, control.dataset.claim);
    closeDialog();
    renderBoard();
  }
}

function closeDialog() {
  const dialog = app.querySelector("#question-dialog");
  if (dialog?.open) dialog.close();
  pausePlayback();
  appState.active = null;
  appState.dialogMode = "QUESTION";
  appState.error = "";
}

async function startGame() {
  appState.screen = "LOADING";
  app.innerHTML = `<section class="loading-card"><span class="loading-spinner" aria-hidden="true"></span><p>${escapeHtml(text("loadingQuestions"))}</p></section>`;
  try {
    await getAccessToken();
    appState.categories = await loadQuestionCategories(appState.questionLanguage);
    appState.game = createGame(appState.categories);
    await initializeSpotifyPlayer((error, state) => {
      if (error) appState.error = localeError(error, "connectionFailed");
      if (!state) return;
      appState.playback = {
        duration: state.duration || 0,
        position: state.position || 0,
        paused: Boolean(state.paused),
        trackWindow: state.track_window,
        updatedAt: performance.now()
      };
      if (appState.active && app.querySelector("#question-dialog")?.open) renderDialog();
    });
    appState.error = "";
    renderBoard();
  } catch (error) {
    appState.error = localeError(error, error?.code === "questions_unavailable" ? "questionDataFailed" : "connectionFailed");
    renderConfiguration();
    return;
  }
  if (appState.error) {
    const alert = document.createElement("p");
    alert.className = "status-message error-message player-error-banner";
    alert.setAttribute("role", "alert");
    alert.textContent = appState.error;
    app.querySelector(".game-header")?.after(alert);
  }
}

function installGlobalHandlers() {
  app.addEventListener("click", handleClick);
  window.setInterval(updatePlaybackDisplay, 250);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && app.querySelector("#question-dialog")?.open) {
      pausePlayback();
      appState.active = null;
      appState.dialogMode = "QUESTION";
    }
  });
  app.addEventListener("input", (event) => {
    if (event.target.matches('[data-action="seek"]')) {
      appState.playback.position = Number(event.target.value);
      appState.playback.updatedAt = performance.now();
      event.target.closest(".audio-controls").querySelector(".time-label").textContent = formatTime(Number(event.target.value));
    }
  });
  app.addEventListener("change", (event) => {
    if (event.target.matches('[data-action="seek"]')) {
      seekPlayback(Number(event.target.value)).catch(() => {
        appState.error = text("playbackError");
        renderDialog();
      });
    }
  });
  app.addEventListener("cancel", (event) => {
    if (event.target.matches("#question-dialog")) {
      event.preventDefault();
      closeDialog();
    }
  }, true);
  app.addEventListener("click", (event) => {
    if (event.target.matches("#question-dialog")) {
      const bounds = event.target.getBoundingClientRect();
      const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
      if (outside) closeDialog();
    }
  });
}

function updatePlaybackDisplay() {
  const dialog = app.querySelector("#question-dialog");
  if (!dialog?.open || !appState.active) return;
  const playback = appState.playback;
  const currentPosition = playback.paused
    ? playback.position
    : Math.min(playback.duration, playback.position + performance.now() - playback.updatedAt);
  const slider = dialog.querySelector(".progress-slider");
  const timeLabels = dialog.querySelectorAll(".audio-controls .time-label");
  const playButton = dialog.querySelector(".playback-button");
  if (slider && document.activeElement !== slider) slider.value = String(currentPosition);
  if (timeLabels[0]) timeLabels[0].textContent = formatTime(currentPosition);
  if (timeLabels[1]) timeLabels[1].textContent = formatTime(playback.duration);
  if (playButton) {
    playButton.textContent = playback.paused ? "▶" : "Ⅱ";
    playButton.setAttribute("aria-label", text(playback.paused ? "play" : "pause"));
    playButton.title = text(playback.paused ? "play" : "pause");
  }
}

async function initialize() {
  installGlobalHandlers();
  try {
    await loadLocale(appState.uiLanguage);
    const completedRedirect = await completeSpotifyRedirect(getRedirectUri());
    if (completedRedirect || hasSpotifySession()) {
      await startGame();
      return;
    }
  } catch (error) {
    appState.error = localeError(error);
  }
  renderConfiguration();
}

initialize();
