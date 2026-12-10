// Looks up every book in src/constants/books.js on Open Library and saves,
// into public/books/:
//   <slug>.jpg   the cover (skipped if it already exists)
// and into src/constants/books.generated.json the page count, year and Open
// Library link for each book.
// Run it after adding a book: `npm run books`. Nothing is fetched at runtime.
import { mkdir, writeFile, access } from 'node:fs/promises';
import { books } from '../src/constants/books.js';

const OUT = new URL('../public/books/', import.meta.url);
const UA = { 'User-Agent': 'portfolio-bookshelf/1.0 (personal site build script)' };
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const exists = (u) => access(u).then(() => true, () => false);

async function lookup(book) {
  const q = book.isbn
    ? `isbn=${book.isbn}`
    : `title=${encodeURIComponent(book.title)}&author=${encodeURIComponent(book.author ?? '')}`;
  const res = await fetch(`https://openlibrary.org/search.json?${q}&limit=5&fields=key,title,author_name,cover_i,number_of_pages_median,first_publish_year`, { headers: UA });
  const { docs = [] } = await res.json();
  return docs.find((d) => d.cover_i) ?? docs[0] ?? null;
}

await mkdir(OUT, { recursive: true });
const meta = {};
for (const book of books) {
  const id = slug(book.title);
  const doc = await lookup(book);
  meta[id] = {
    pages: doc?.number_of_pages_median ?? null,
    year: doc?.first_publish_year ?? null,
    openLibrary: doc?.key ? `https://openlibrary.org${doc.key}` : null,
  };
  const file = new URL(`${id}.jpg`, OUT);
  if (await exists(file)) {
    console.log(`= ${book.title} (cover already saved)`);
    continue;
  }
  const src = book.cover ?? (doc?.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg?default=false` : null);
  if (!src) {
    console.warn(`! ${book.title}: no cover found; add a cover URL to its line in books.js`);
    continue;
  }
  const img = await fetch(src, { headers: UA });
  if (!img.ok) {
    console.warn(`! ${book.title}: cover download failed (${img.status})`);
    continue;
  }
  await writeFile(file, Buffer.from(await img.arrayBuffer()));
  console.log(`+ ${book.title} (${meta[id].pages ?? '?'} pages)`);
}
await writeFile(new URL('../src/constants/books.generated.json', import.meta.url), JSON.stringify(meta, null, 2) + '\n');
