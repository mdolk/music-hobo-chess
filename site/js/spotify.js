const TOKEN_STORAGE_KEY = "music-hobo-chess.spotify-session";
const CLIENT_ID_STORAGE_KEY = "music-hobo-chess.spotify-client-id";
const PENDING_STATE_KEY = "music-hobo-chess.spotify-state";
const PENDING_VERIFIER_KEY = "music-hobo-chess.spotify-verifier";
const PENDING_CLIENT_ID_KEY = "music-hobo-chess.spotify-pending-client-id";
const AUTHORIZE_URL = "https://accounts.spotify.com/authorize";
const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API_URL = "https://api.spotify.com/v1";
const SCOPES = [
  "streaming",
  "user-read-email",
  "user-read-private",
  "user-modify-playback-state"
];

let player = null;
let deviceId = null;

function storageGet(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // Storage may be unavailable in private browsing; the current authorization can still work.
  }
}

function readTokens() {
  try {
    return JSON.parse(storageGet(sessionStorage, TOKEN_STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

function saveTokens(tokens) {
  storageSet(sessionStorage, TOKEN_STORAGE_KEY, JSON.stringify(tokens));
}

function spotifyError(code, cause) {
  const error = new Error(code);
  error.code = code;
  if (cause) error.cause = cause;
  return error;
}

async function postToken(parameters) {
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(parameters)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw spotifyError("authorization_failed", result);
  return result;
}

async function refreshAccessToken() {
  const current = readTokens();
  if (!current?.refresh_token) throw spotifyError("authorization_failed");
  try {
    const result = await postToken({
      grant_type: "refresh_token",
      refresh_token: current.refresh_token,
      client_id: storageGet(localStorage, CLIENT_ID_STORAGE_KEY) || ""
    });
    const next = {
      ...current,
      ...result,
      refresh_token: result.refresh_token || current.refresh_token,
      expires_at: Date.now() + result.expires_in * 1000
    };
    saveTokens(next);
    return next.access_token;
  } catch (error) {
    throw spotifyError("authorization_failed", error);
  }
}

export async function getAccessToken(forceRefresh = false) {
  const current = readTokens();
  if (!current) throw spotifyError("authorization_failed");
  if (!forceRefresh && current.access_token && current.expires_at > Date.now() + 60_000) {
    return current.access_token;
  }
  if (current.refresh_token) return refreshAccessToken();
  if (current.access_token && current.expires_at > Date.now()) return current.access_token;
  throw spotifyError("authorization_failed");
}

export function getStoredClientId() {
  return storageGet(localStorage, CLIENT_ID_STORAGE_KEY) || "";
}

export function storeClientId(clientId) {
  storageSet(localStorage, CLIENT_ID_STORAGE_KEY, clientId);
}

export function hasSpotifySession() {
  const tokens = readTokens();
  return Boolean(tokens?.access_token || tokens?.refresh_token);
}

export async function beginSpotifyAuthorization(clientId, redirectUri) {
  const verifierBytes = crypto.getRandomValues(new Uint8Array(64));
  const verifier = Array.from(verifierBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const challengeBytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = btoa(String.fromCharCode(...new Uint8Array(challengeBytes)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  const stateBytes = crypto.getRandomValues(new Uint8Array(24));
  const state = Array.from(stateBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

  storageSet(sessionStorage, PENDING_STATE_KEY, state);
  storageSet(sessionStorage, PENDING_VERIFIER_KEY, verifier);
  storageSet(sessionStorage, PENDING_CLIENT_ID_KEY, clientId);
  storeClientId(clientId);

  const authorizationUrl = new URL(AUTHORIZE_URL);
  authorizationUrl.search = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    code_challenge_method: "S256",
    code_challenge: challenge,
    state,
    scope: SCOPES.join(" ")
  });
  window.location.assign(authorizationUrl);
}

export async function completeSpotifyRedirect(redirectUri) {
  const currentUrl = new URL(window.location.href);
  const code = currentUrl.searchParams.get("code");
  const oauthError = currentUrl.searchParams.get("error");
  if (!code && !oauthError) return false;

  const cleanUrl = `${currentUrl.pathname}${currentUrl.hash}`;
  window.history.replaceState({}, document.title, cleanUrl);
  if (oauthError) throw spotifyError("authorization_failed");

  const expectedState = storageGet(sessionStorage, PENDING_STATE_KEY);
  const state = currentUrl.searchParams.get("state");
  const verifier = storageGet(sessionStorage, PENDING_VERIFIER_KEY);
  const clientId = storageGet(sessionStorage, PENDING_CLIENT_ID_KEY) || getStoredClientId();
  if (!state || state !== expectedState || !verifier || !clientId) {
    throw spotifyError("authorization_failed");
  }

  try {
    const result = await postToken({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      code_verifier: verifier
    });
    saveTokens({ ...result, expires_at: Date.now() + result.expires_in * 1000 });
    sessionStorage.removeItem(PENDING_STATE_KEY);
    sessionStorage.removeItem(PENDING_VERIFIER_KEY);
    sessionStorage.removeItem(PENDING_CLIENT_ID_KEY);
    return true;
  } catch (error) {
    throw spotifyError("authorization_failed", error);
  }
}

function loadPlaybackSdk() {
  if (window.Spotify?.Player) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(spotifyError("player_unavailable")), 15_000);
    window.onSpotifyWebPlaybackSDKReady = () => {
      window.clearTimeout(timeout);
      resolve();
    };
    const script = document.createElement("script");
    script.src = "https://sdk.scdn.co/spotify-player.js";
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timeout);
      reject(spotifyError("player_unavailable"));
    };
    document.head.append(script);
  });
}

export async function initializeSpotifyPlayer(onStatus) {
  await loadPlaybackSdk();
  player = new window.Spotify.Player({
    name: "Music Hobo Chess",
    getOAuthToken: (callback) => {
      getAccessToken().then(callback).catch((error) => onStatus?.(error));
    },
    volume: 0.8
  });

  return new Promise((resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(spotifyError("player_unavailable"));
    }, 20_000);
    const fail = (error) => {
      onStatus?.(error);
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      const code = error?.code || (error?.message?.toLowerCase().includes("premium") ? "premium_required" : "player_unavailable");
      reject(spotifyError(code, error));
    };

    player.addListener("ready", ({ device_id: readyDeviceId }) => {
      deviceId = readyDeviceId;
      settled = true;
      window.clearTimeout(timeout);
      resolve(player);
    });
    player.addListener("not_ready", () => onStatus?.(spotifyError("player_unavailable")));
    player.addListener("initialization_error", fail);
    player.addListener("authentication_error", () => fail(spotifyError("authorization_failed")));
    player.addListener("account_error", () => fail(spotifyError("premium_required")));
    player.addListener("playback_error", () => onStatus?.(spotifyError("playback_failed")));
    player.addListener("player_state_changed", (state) => onStatus?.(null, state));

    player.connect().then((connected) => {
      if (!connected && !settled) fail(spotifyError("player_unavailable"));
    }).catch(fail);
  });
}

async function spotifyRequest(path, options = {}) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const token = await getAccessToken(attempt === 1);
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      }
    });
    if (response.status === 401 && attempt === 0) continue;
    if (response.ok) return response;
    let detail = "";
    try {
      const body = await response.json();
      detail = body.error?.message || body.error_description || "";
    } catch {
      // Some Spotify errors return an empty body.
    }
    throw spotifyError(response.status === 403 && /premium/i.test(detail) ? "premium_required" : "playback_failed");
  }
  throw spotifyError("playback_failed");
}

export async function playTrack(uri) {
  if (!player || !deviceId) throw spotifyError("player_unavailable");
  try {
    await player.activateElement?.();
    await spotifyRequest("/me/player", {
      method: "PUT",
      body: JSON.stringify({ device_ids: [deviceId], play: true })
    });
    await spotifyRequest(`/me/player/play?device_id=${encodeURIComponent(deviceId)}`, {
      method: "PUT",
      body: JSON.stringify({ uris: [uri] })
    });
  } catch (error) {
    if (error?.code) throw error;
    throw spotifyError("playback_failed", error);
  }
}

export async function togglePlayback(paused) {
  if (!player) throw spotifyError("player_unavailable");
  if (paused) await player.resume();
  else await player.pause();
}

export async function seekPlayback(positionMs) {
  if (!player) return;
  await player.seek(positionMs);
}

export async function getPlayerState() {
  return player?.getCurrentState() || null;
}

export async function pausePlayback() {
  if (!player) return;
  try {
    await player.pause();
  } catch {
    // Closing a dialog should be safe even if the SDK disconnected between events.
  }
}

export async function disconnectSpotify() {
  await pausePlayback();
  player?.disconnect();
  player = null;
  deviceId = null;
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Session state is already unavailable.
  }
}
