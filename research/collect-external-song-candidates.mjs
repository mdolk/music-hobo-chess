import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const queryGroups = {
  "Kärringjumpa": ["Olivia Newton-John 80s hits", "Boney M disco hits", "Village People YMCA", "Gloria Gaynor I Will Survive"],
  "Dansbandshits": ["Vikingarna Leende guldbruna ögon", "Sten & Stanley Jag vill vara din Margareta", "Lasse Stefanz De sista ljuva åren", "Sven-Ingvars Två mörka ögon"],
  "Svenskt 1940-tal": ["Ulla Billquist Min soldat", "Alice Babs Swing it magistern", "Zarah Leander Sång om syrsor"],
  "Svenskt 1950-tal": ["Owe Thörnqvist Varm korv boogie", "Siw Malmkvist Augustin", "Povel Ramel Gräsänkling blues"],
  "Svenskt 1960-tal": ["Lill-Babs Leva livet", "Hootenanny Singers Omkring tiggarn från Luossa", "Siw Malmkvist Mamma är lik sin mamma"],
  "Svenskt 1970-tal": ["Ted Gärdestad Sol vind och vatten", "ABBA SOS", "Pugh Rogefeldt Små lätta moln"],
  "Svenskt 1980-tal": ["Gyllene Tider Sommartider", "Carola Främling", "Europe The Final Countdown"],
  "Svenskt 1990-tal": ["Ace of Base The Sign", "Robyn Show Me Love", "Roxette Joyride"],
  "Svenskt 2000-tal": ["Håkan Hellström Kom igen Lena", "Kent Dom andra", "The Ark It Takes a Fool to Remain Sane"],
  "Svenskt 2010-tal": ["Avicii Wake Me Up", "Veronica Maggio Jag kommer", "Laleh Some Die Young"],
  "Svenskt 2020-tal": ["Hov1 Mitten av september", "Zara Larsson Can't Tame Her", "Victor Leksell Svag", "Miriam Bryant Ge upp igen"],
  "Allsångslåtar": ["Evert Taube Sjösala vals", "Lasse Berghagen Teddybjörnen Fredriksson", "Lill Lindfors Sången han sjöng var min egen"],
  "Sportlåtar": ["Glenmark Eriksson Strömstedt När vi gräver guld i USA", "Nick Borgen Den glider in", "Markoolio Mera mål", "Tre Kronor Den glider in"],
  "Hästlåtar": ["Pippi Långstrump Här kommer Pippi Långstrump", "My Little Pony Swedish theme song", "Min ponny Dolores"],
  "Svenska melodifestivalen": ["Carola Främling Melodifestivalen", "Herreys Diggi-Loo Diggi-Ley", "Tommy Körberg Stad i ljus"],
  Eurovision: ["ABBA Waterloo Eurovision", "Loreen Euphoria Eurovision", "Johnny Logan Hold Me Now Eurovision"],
  "Disney-favoriter": ["Disney svenska soundtrack Hakuna Matata", "Disney svenska soundtrack Slå dig fri", "Disney svenska soundtrack Snart är det jag som är kung"],
  "Svenska TV-serier": ["Sunes Jul Thomas Lindahl signaturmelodi", "Någonstans i Sverige Min soldat Ulla Billquist", "Svensk TV-serie signaturmelodi"]
};

async function searchItunes(term) {
  const url = new URL("https://itunes.apple.com/search");
  url.search = new URLSearchParams({ term, entity: "song", limit: "25", country: "SE" });
  const response = await fetch(url, { headers: { "User-Agent": "music-hobo-chess-research/1.0" } });
  if (!response.ok) throw new Error(`iTunes search failed (${response.status}) for: ${term}`);
  const result = await response.json();
  return {
    query: term,
    sourceUrl: url.toString(),
    resultCount: result.resultCount,
    candidates: result.results.map((track) => ({
      title: track.trackName,
      artist: track.artistName,
      album: track.collectionName,
      releaseDate: track.releaseDate,
      genre: track.primaryGenreName,
      durationMs: track.trackTimeMillis,
      sourceUrl: track.trackViewUrl || track.collectionViewUrl,
      sourceId: track.trackId
    }))
  };
}

const jobs = Object.entries(queryGroups).flatMap(([category, queries]) =>
  queries.map((query) => ({ category, query }))
);
const output = Object.fromEntries(Object.keys(queryGroups).map((category) => [category, []]));
let cursor = 0;
const workerCount = 1;
const workers = Array.from({ length: workerCount }, async () => {
  while (cursor < jobs.length) {
    const job = jobs[cursor++];
    try {
      output[job.category].push(await searchItunes(job.query));
      await new Promise((resolve) => setTimeout(resolve, 350));
    } catch (error) {
      output[job.category].push({ query: job.query, error: String(error) });
    }
  }
});
await Promise.all(workers);

const destination = resolve(scriptDirectory, "external-song-candidates-SE.json");
await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, `${JSON.stringify({
  researchDate: new Date().toISOString().slice(0, 10),
  language: "SE",
  status: "raw external search leads only; not curated and not fact-checked",
  sourceName: "Apple iTunes Search API",
  sourceHome: "https://www.apple.com/itunes/",
  queryMethod: "Search an external catalog for title, artist, release metadata, and external track pages. Spotify lookup is not performed by this script. Manually verify relevance and original release date against stronger external sources before any Spotify lookup.",
  categories: output
}, null, 2)}\n`);

console.log(`Saved external iTunes candidate results for ${Object.keys(queryGroups).length} categories to ${destination}`);
