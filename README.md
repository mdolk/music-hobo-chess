# music-hobo-chess

A static Spotify-powered music guessing game for two teams: red and blue. Teams listen to a song, answer a question, and claim or lock tiles on a shared 5×5 board.

## Requirements

- A Spotify account with **Premium** (required by Spotify for browser playback).
- A Spotify app Client ID from the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
- HTTPS hosting. GitHub Pages works with a free GitHub account when the repository is public.
- Node.js 20 or newer to validate, encode, and test the question data.

## Repository layout

- `site/` contains the static application published to GitHub Pages.
- `site/js/` contains the game rules, question loader, Spotify integration, and UI.
- `site/locales/` contains translated UI text.
- `site/questions/` contains generated, XOR/Base64-obfuscated question categories and their language manifests. Do not edit these generated files directly.
- `scripts/questions/` contains the readable source question categories.
- `scripts/` contains question validation and encoding utilities.
- `research/question-writing-guide.md` contains the recommended research and writing workflow for creating accurate, spoiler-free music questions.
- `.github/workflows/deploy.yml` tests and publishes `site/` to GitHub Pages after a push to `main`.
- `test/` contains automated tests for question data and game rules.

## Run locally

Generate the deployable question files, then serve the `site/` folder over HTTP. For example:

```sh
npm run build:questions
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open `http://127.0.0.1:8000/`. Spotify requires HTTPS for deployed playback and OAuth redirect URIs; the loopback IP is supported for local development. Add the exact local address displayed by the app (including its trailing slash) to the Spotify app's allowed redirect URIs. To run automated checks:

```sh
npm test
npm run build:questions
```

The initial version supports Swedish (`SE`) UI and question data. The UI language and question language are separate so additional translation files and question directories can be added independently.

## Connect to Spotify

1. Create a Spotify app in the Developer Dashboard and copy its Client ID into the setup screen.
2. Add the exact redirect URI displayed in the setup screen to the app's **Redirect URIs**. For the repository's GitHub Pages deployment it is `https://mdolk.github.io/music-hobo-chess/`.
3. Save the Spotify app settings, then choose **Connect to Spotify** and approve the requested permissions.

The app uses OAuth Authorization Code with PKCE; no client secret is embedded in the site. The Client ID is stored in local storage, while authorization tokens are kept in session storage. Spotify account access can be disconnected from the game board.

## How to play

- A new game randomly selects five question categories and places five distinct questions from each category in a row.
- Opening an unanswered tile starts its song in the Spotify Web Playback SDK in the browser. Spotify Premium is needed; the app does not control another Spotify player.
- Reveal the answer directly, or show five multiple-choice answers. Choosing an answer shows feedback and marks the question answered.
- Use the icon buttons to set the tile to a blue or red claim, lock it for either team, or remove a claim. Changing a claim does not reset the question.
- Once a claimed question is answered, a team may challenge it if unused questions remain in that category. The replacement inherits the claim; the old tile is discarded.
- Escape closes the question dialog and stops playback. A song ending leaves the player stopped.

## Question category JSON format

Each source category is one UTF-8 JSON file in `scripts/questions/<LANGUAGE>/<categoryId>.json`. The file is a JSON object with these properties:

| Property | Type | Rules |
| --- | --- | --- |
| `schemaVersion` | number | Currently `1`. Change this only alongside a compatible validator and app loader. |
| `categoryId` | string | Unique lowercase identifier made of letters, numbers, and hyphens. It must match the source filename without `.json`. |
| `language` | string | Two-letter uppercase language code matching the directory, for example `SE`. |
| `title` | string | Category name displayed beside the board row. |
| `questionMustHideIdentity` | boolean (optional) | If `true`, the validator rejects question prompts containing the corresponding song title or artist name. Use this for spoiler-free clue categories. |
| `questions` | array | At least 10 question objects; each question ID must be unique within its category. |

Each object in `questions` has the following fields:

| Property | Type | Rules |
| --- | --- | --- |
| `id` | string | Stable, non-empty question identifier unique in this category. |
| `spotifyUri` | string | Spotify track URI in the form `spotify:track:<track-id>`. |
| `title` | string | Song title shown in the question dialog. |
| `artist` | string | Song artist shown in the question dialog. |
| `question` | string | The prompt presented to the players. |
| `answer` | string | The correct answer; it must exactly match one of the five choices. |
| `choices` | array of 5 strings | Five distinct, non-empty choices, with exactly one choice equal to `answer`. |
| `triviaSourceUrl` | string | HTTPS URL for the question's factual source. |
| `triviaComment` | string (optional) | Supporting note or research comment displayed with the answer. |

Example source category (`scripts/questions/SE/example.json`):

```json
{
  "schemaVersion": 1,
  "categoryId": "example",
  "language": "SE",
  "title": "Exempelkategori",
  "questions": [
    {
      "id": "dancing-queen-artist",
      "spotifyUri": "spotify:track:0GjEhVFGZW8afUYGilagebL",
      "title": "Dancing Queen",
      "artist": "ABBA",
      "question": "Vilken artist framför låten Dancing Queen?",
      "answer": "ABBA",
      "choices": ["ABBA", "Queen", "Toto", "a-ha", "Europe"],
      "triviaSourceUrl": "https://en.wikipedia.org/wiki/Dancing_Queen",
      "triviaComment": "Demofråga: välj artisten som framför låten."
    }
  ]
}
```

The example shows one question for clarity; a real category must contain **at least 10**. The validator checks schema, required strings, ID uniqueness, Spotify URI shape, HTTPS source links, exactly five distinct choices, and that the answer appears exactly once.

### Encoding question data

Keep readable source files in `scripts/questions/`. Run `npm run build:questions` to validate each category and generate a `site/questions/<LANGUAGE>/manifest.json` plus encoded category files. Each generated file uses this envelope:

```json
{
  "encoding": "xor-base64-v1",
  "payload": "..."
}
```

The payload is UTF-8 JSON bytes XORed with the app's fixed key, then Base64-encoded. This is only light obfuscation to reduce accidental spoilers: the key and decoder ship to the browser, so this format is **not encryption** and must not be used to protect confidential data. Re-run the build script whenever source questions change.

## Deployment

Before the first workflow run, enable Pages once in the repository settings: open **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**, and save. Without this initial setup, `actions/configure-pages` can fail with “Get Pages site failed” / “Not Found” because the repository does not have a Pages site yet. The action's automatic enablement option requires a separately configured PAT or GitHub App token; the workflow intentionally uses the simpler one-time settings setup instead.

After Pages is enabled, a push to `main` (or a manual workflow dispatch) runs the tests, validates/encodes question data, and publishes `site/`. Confirm that the deployed URL matches the redirect URI configured in the Spotify Developer Dashboard.
