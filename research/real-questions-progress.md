# Swedish music-question research log

Goal: populate the 18 requested Swedish categories with researched questions. Five original placeholder categories have been removed. Target: at least 10 questions per category (180 total), Swedish prompts, varied trivia, exactly five answer choices, and no song title or artist name in the question text.

## Research rules

- **Candidate-first order:** find candidate songs in a non-Spotify source, save the source and proposed title/artist, then use Spotify Web UI search only to resolve those exact candidates to Spotify track URIs. Never use Spotify search to generate the candidate list.
- Keep raw external search results separate from manually curated candidates; a search result alone is not proof a song belongs in a category.
- Verify dates/category fit and question facts against reliable external sources; prefer primary sources (SVT, Sveriges Radio, Eurovision.tv, FIFA, etc.).
- Ask varied questions about context, history, people, contest facts, musical/cultural context and themes—not just artist/title identification.
- Never put the associated song title or artist in the question prompt. Review this both manually and in validation.
- Mark uncertain facts for follow-up instead of presenting guesses as true.

## Sources and tools checked

- `collect-external-song-candidates.mjs` queries the Apple iTunes Search API first for candidate discovery, metadata and external catalog links. This is an external source, but broad queries return irrelevant results; the generated data is only a raw lead dump and requires curation.
- Spotify Web UI lookups have been made for all completed researched categories. Never use Spotify search to generate candidates; every candidate must be externally sourced first.
- Final factual citations should be specific to each question and, when possible, link to primary or authoritative sources such as Sveriges Radio, SVT/Mellopedia, Eurovision.tv, FIFA, the National Library of Sweden, or Svenskt kvinnobiografiskt lexikon.

## Workflow correction

The initial exploratory pass incorrectly began with Spotify searches. That reversed workflow does not meet the research rule. All Spotify-first candidate results were exploratory and are invalidated; do not copy them into question data. The former `spotify-track-candidates-SE.json` file was removed. `external-song-candidates-SE.json` contains raw external API leads, not approved questions; irrelevant results must be discarded and selected candidates verified against external sources before any Spotify lookup.

## User-directed workflow update

- Use Chrome DevTools against Spotify's web search UI for URI lookup; do not call Spotify MCP search tools, to avoid rate limiting.
- Curated candidates in `curated-song-candidates-SE.json` were resolved in the Spotify Web UI. Search result metadata and exact track URLs were recorded there. (No Spotify MCP search tool was used.)
- Do not begin implementation/replacement until the external candidate and fact research is sufficiently complete and validated.

## External sources collected

- Eurovision 1974 history and results: <https://en.wikipedia.org/wiki/Eurovision_Song_Contest_1974> (prefer Eurovision.tv for final trivia).
- Melodifestivalen history and format: <https://en.wikipedia.org/wiki/Melodifestivalen> (prefer SVT/Mellopedia for final trivia).
- Svensktoppen history and annual winners: <https://sv.wikipedia.org/wiki/Svensktoppen>, including links to Sveriges Radio's annual chart archive.
- Ulla Billquist biography, discography, and wartime-career context: <https://sv.wikipedia.org/wiki/Ulla_Billquist>; specialist biography: <https://skbl.se/sv/artikel/UllaBillquist>.
- Alice Babs career and film breakthrough: <https://en.wikipedia.org/wiki/Alice_Babs>.
- 1994 FIFA World Cup final standings: <https://en.wikipedia.org/wiki/1994_FIFA_World_Cup>; prefer FIFA sources for final trivia where accessible.

## Progress

| Category | External candidates curated | Facts checked | Spotify IDs resolved | Questions written | Status |
| --- | ---: | ---: | ---: | ---: | --- |
| Kärringjumpa | 11 / 10 | 11 / 10 | 11 / 10 | 11 / 10 | Workout/aerobics meaning confirmed by user; 11 distinct songs researched and matched, spoiler checks, tests and build pass |
| Dansbandshits | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Ten distinct songs sourced, Spotify Web UI matches recorded, identity-hidden prompts validated; tests and build pass |
| Svenskt 1940-tal | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Validated with spoiler/identity checks, tests, and build |
| Svenskt 1950-tal | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Validated with spoiler/identity checks, tests, and build |
| Svenskt 1960-tal | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Validated with spoiler/identity checks, tests, and build |
| Svenskt 1970-tal | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Validated with ten distinct tracks; tests and build pass |
| Svenskt 1980-tal | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Validated; spoiler/identity checks, tests, build, and unique-URI checks passed |
| Svenskt 1990-tal | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Ten distinct tracks validated; strict identity/spoiler checks, tests, and build pass |
| Svenskt 2000-tal | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Ten distinct tracks; strict identity validation, tests, and build pass |
| Svenskt 2010-tal | 11 / 10 | 11 / 10 | 11 / 10 | 11 / 10 | Validated: 11 distinct tracks, spoiler checks, full tests and build pass |
| Svenskt 2020-tal | 11 / 10 | 11 / 10 | 11 / 10 | 11 / 10 | Validated: 11 distinct tracks, spoiler checks, full tests and build pass |
| Allsångslåtar | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Validated: 10 distinct tracks, spoiler checks, full tests and build pass |
| Sportlåtar | 11 / 10 | 11 / 10 | 11 / 10 | 11 / 10 | Validated: 11 distinct tracks; unresolved women’s-team anthem excluded; tests and build pass |
| Hästlåtar | 11 / 10 | 11 / 10 | 11 / 10 | 11 / 10 | Validated: 11 distinct tracks, identity-hidden Swedish prompts, unique Spotify URIs; tests and build pass |
| Svenska melodifestivalen | 11 / 10 | 11 / 10 | 11 / 10 | 11 / 10 | Eleven distinct winners sourced, Spotify Web UI matches recorded, identity-hidden prompts validated; tests and build pass |
| Eurovision | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 | Source-supported draft; Spotify recording for 1966 is a 1966 studio single but credits different performers than the ESC performance, trivia now refers to placement |
| Disney-favoriter | 11 / 10 | 11 / 10 | 11 / 10 | 11 / 10 | Eleven Swedish soundtrack recordings sourced, resolved in Spotify Web UI, and drafted; Snow White lead excluded because a Swedish-version recording was uncertain |
| Svenska TV-serier | 11 / 10 | 11 / 10 | 11 / 10 | 11 / 10 | Eleven series-linked songs sourced and matched in Spotify Web UI; uncertain “En som heter Okvin” lead excluded |

## Decisions and cautions

- Category titles stay in Swedish exactly as requested.
- Original demo categories were removed at the user's request. All 18 requested categories now have at least ten researched and drafted questions.
- Do not copy catalog candidates into app question files until exact song identity, category fit, release/contest metadata and a useful source-backed clue are established.
- Dansbandshits: sourced song histories confirm ten distinct dansband recordings. Spotify Web UI resolved the original or album-appropriate performances for all ten; each question has a song-specific fact source and hides the title and performer.
- Svenska melodifestivalen: sourced histories confirm 11 distinct winning entries from 1981–2016. Spotify Web UI resolved the Swedish or specific contest recording for each; Carola's 1991 entry shares its Spotify URI with the Eurovision category, and Carola's 1983 entry shares its URI with the 1980s category. Those are same original recordings in separate topic sets, not duplicate slots within this category. Each Mello question uses category-specific context and hides the title and performer.
- The question's `triviaSourceUrl` should source the fact asked in the prompt, not merely the streaming track metadata.
- Do not count repeat recordings as distinct songs to reach ten questions, and do not use a later live/compilation release when the category depends on original era; the same question cannot reuse a Spotify URI.
- 1940s discography evidence confirms Ulla Billquist recordings dated 1940, 1942, 1944 and 1945, plus a final 1946 recording; Alice Babs candidates include her 1942 composition and film soundtrack tracks. The draft has ten distinct Spotify Web UI URIs and ten prompts, but still requires strict spoiler validation and a full build/test pass.
- Svenskt 1980-tal candidate and fact sources include song-specific histories for Gyllene Tider, Carola, Tomas Ledin, Freestyle, Attack, and Roxette; Eurovision facts for the 1983–1985 entries; Herreys' contest result; and externally checked history of Europe's 1986 single. Spotify URI lookups were performed in the Spotify Web UI only after candidates were saved separately in the curated record.
- Svenskt 1990-tal candidates include song-level sources for chart histories, awards, Eurovision countback, a film placement, production credits, video censorship, and album sales. Each candidate was recorded before its exact track was resolved in Spotify's Web UI; the Spotify search for Robyn's similarly titled song was explicitly disambiguated from Robin S.'s separate recording.
- Svenskt 2010-tal candidates were externally sourced and fact-checked before Spotify lookup; 11 distinct tracks were resolved from Spotify Web UI. Candidate set spans 2010–2015 and includes chart, award, contest, songwriting, release-format, album and dedication trivia. The 2000s curated ledger was reconciled against the final question file: removed an unused lead and restored the omitted Håkan Hellström track.
- Svenskt 2020-tal candidates were externally sourced and fact-checked before Spotify lookup; 11 distinct tracks were resolved in Spotify Web UI. Candidate set includes chart longevity, national/Eurovision contests, dialect, songwriting, video location, source of a title, and album context.
- Allsångslåtar uses song-specific external sources for singalong practice, school-ceremony use, Allsång på Skansen's signature tune, or song origins. Ten distinct exact-title Spotify Web UI matches were resolved only after source checking; raw Apple leads were not used as question facts.
- Sportlåtar candidates were selected from song-specific histories and the Swedish sports-song archive, then their event/club relevance and clue facts were checked before Spotify. Eleven used tracks span football tournament anthems from 1994, 2000, 2002, 2004, 2006 and 2008, plus club/ice-hockey entrance songs. "In med bollen" had its Spotify URI resolved during earlier work; all new lookups used Spotify Web UI after external research. The separate 2003 women's-team anthem remains unresolved and excluded.
- Hästlåtar: complete and validated at 11 distinct works, with 11 fact sources, 11 exact Spotify Web UI matches, and 11 varied Swedish questions. The three Swedish recordings are "Min ponny" (Gullan Bornemark), "Min häst har blivit sjuk" (Ola Magnell), and "En häst utan namn" (Family Four); the remaining works are Wildfire (Michael Murphey), Tennessee Stud (Jimmy Driftwood), Chestnut Mare (The Byrds), Heavy Horses (Jethro Tull), Run for the Roses (Dan Fogelberg), The Strawberry Roan (Paul Hamblin), All the Pretty Little Horses (Pete Seeger), and Dave Brubeck's jazz arrangement of Camptown Races. Two distinct recordings of the Skewball/Stewball ballad family were deliberately not counted twice; Billy Murray's exact Camptown Races recording and the 1917 Prince's Orchestra Old Gray Mare recording were not available as exact Spotify matches, so distinct available studio/medley versions were selected and documented. An attempted Olle Adolphson "Hästen" entry was invalidated because its cited source was for an unrelated song. Other Swedish title leads (EBB's "Hästar har ingen humor", Trazan & Banarne's "Min häst", and Stefan Sundström's two titled tracks) remain excluded until lyric-level theme/context can be verified. All 11 prompts hide title/artist identity and use distinct Spotify URIs; `npm test` and `npm run build:questions` pass.
- For Sportlåtar, the separately researched women's-team anthem "Gula & blå (tjejernas år i år)" had no convincing exact-title/artist result in Spotify Web UI. It remains documented as unresolved and is excluded from the question set and the eligible candidate count; eleven other fact-checked candidates were matched and used.
- Kärringjumpa was interpreted as workout/aerobics music per the user's clarification. The final 11-song set uses song-specific histories for "Physical" (the 1981 gym-set music video), "Maniac" (the Flashdance home-workout montage), "Flashdance... What a Feeling" (dance as a metaphor for pursuing goals), "Eye of the Tiger" (riff shaped around boxing punches), "Gonna Fly Now" (Rocky's 72-step training run), "Burning Heart" (Rocky IV's Cold War boxing theme), "Heart's on Fire" (Rocky IV training sequence and Billboard review), "You're the Best" (The Karate Kid tournament montage), "Breakdance" (Irene Cara's South Bronx dance context), "Fame" (film performance and later TV theme), and "Call on Me" (aerobics-class video). Each title/artist was curated from external song sources before Spotify Web UI lookup. The 11 matched Spotify URIs are unique; all prompts are Swedish and hide the track identity. `npm test` and `npm run build:questions` pass.
- Disney-favoriter: eleven Swedish-language film recordings from Lejonkungen (four), Aladdin (two), Pocahontas, Den lilla sjöjungfrun (two), Frost, and Mulan were externally sourced, fact-checked, and resolved in Spotify Web UI. The uncertain Swedish Snow White recording was excluded rather than guessed. Question facts cover scene context, story, award history, language, musical influence and songwriting function; all 11 recordings have distinct URIs and identity-hidden Swedish prompts.
- Svenska TV-serier: eleven distinct series-linked recordings were externally sourced and verified, then matched in Spotify Web UI. Macken contributes four songs including its Björn Skifs opening-theme version; other entries cover Bert, Sparvöga, Någonstans i Sverige, Tre Kronor, Låt hjärtat va' me', Livet enligt Rosa, and Lorry. "En som heter Okvin" remains excluded because the available lead did not establish a song-specific link to an eligible series; the separately sourced "Konfirmationspresenten" lead was also not counted because its exact Spotify recording was not resolved. The 11 questions use distinct track URIs and identity-hidden Swedish prompts.
