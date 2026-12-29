# Guide to researching and writing music questions

Use this workflow for every category. The goal is a fair, fact-checked music quiz—not a track-identification test.

## 1. Start with the category and external sources

- Define what belongs in the category before gathering songs. Interpret ambiguous category names explicitly and keep the requested category title unchanged.
- Find candidate songs in reliable sources outside Spotify. Prefer primary or authoritative sources where available: broadcasters, contest organizers, chart archives, official artist or label pages, national film databases, and library catalogues.
- Do **not** use Spotify search to discover candidates. Spotify is for matching an already-researched candidate to a recording, not for deciding that a song belongs in the category.
- Keep raw search results separate from curated candidates. Record the proposed song, performer, category evidence, useful facts, and source URLs before looking it up in Spotify.
- Verify both the category connection and the particular fact you plan to ask about. A title appearing in a broad list or search result is not enough evidence by itself.

## 2. Match the researched candidate to Spotify

- After the candidate and a useful fact are established, search for that exact title and performer in the Spotify Web UI.
- Check the displayed title, performer, release or album, language, and version. Distinguish original recordings from covers, live versions, remixes, instrumentals, radio edits, and later re-recordings.
- Select the recording that fits the category and the sourced fact. Record its Spotify track URI and what result/version was chosen.
- Exclude uncertain matches. Do not infer a match from a similar title, a compilation, or an artist association alone. Do not pad a category with uncertain tracks or repeated recordings.

## 3. Write a useful, spoiler-free trivia clue

- Write a clue about a fact connected to the recording: its history, context, release, chart performance, contest, film or series use, songwriting, performance, musical style, or cultural significance.
- A question should **not simply ask the player to guess the artist or song title**. Give players a researched clue to reason about instead.
- Keep every question prompt spoiler-free: do not include the song title, performer or artist name, or an obvious title fragment that gives away the identity. Check this manually, including alternate spellings, accents, transliterations, and featured-artist names.
- Avoid prompts that disclose the identity indirectly—for example, by naming a uniquely identifying character or saying “which song by [artist]”. A clue can mention relevant context, but should not make the recording itself explicit.
- Use varied clue types across the category. Avoid asking the same chart-position or release-year question repeatedly when other well-sourced facts are available.
- Phrase the prompt clearly and in the quiz language. Ask one unambiguous question; make sure the sourced fact directly supports its answer.
- Use the trivia comment for brief supporting context or an explanation, not to introduce a second unsupported claim.

## 4. Build fair answer choices

- Provide exactly five distinct choices, with exactly one choice matching the correct answer.
- Make distractors plausible and consistent in type and level of detail. For a year, use years; for a person, use comparable names; for a chart result, use comparable placements.
- Do not include duplicate choices, multiple defensible answers, or options contradicted by the prompt. Check spelling and wording so the correct answer matches exactly one choice.
- Keep the question spoiler-free even when answer choices contain names or titles. The prompt—not an artist/title reveal—should provide the clue.

## 5. Cite and validate

- Give each question a specific HTTPS `triviaSourceUrl` that supports the fact asked in the prompt. Do not cite Spotify metadata as proof of trivia or category fit.
- Prefer the narrowest useful source: a song-specific page or authoritative source about the series, event, chart, award, or recording. Check that the linked page actually supports the answer.
- Keep the source fact and the Spotify match separate in the research ledger: one establishes the trivia/category evidence; the other identifies the playable recording.
- Before marking a category complete, verify that it has at least ten questions about distinct eligible songs and unique Spotify track URIs. Reused tracks do not count as additional distinct questions within a category.
- Run the project tests and question build. Review all prompts for title/artist leakage and manually confirm each fact and Spotify version; automated validation cannot establish factual accuracy or category fit.

## 6. When in doubt, leave it out

- Do not turn an unsupported lead into a question, and do not present a guess as a fact.
- Mark unresolved candidates in the research ledger with the reason they were excluded. Continue with other candidates rather than lowering the evidence bar to reach the target count.
- If the category cannot reach ten verified, distinct recordings, report the shortfall instead of padding it with duplicates or uncertain matches.
