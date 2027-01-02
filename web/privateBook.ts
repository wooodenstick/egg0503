import type { Book } from "./portfolio";
const slot = "golden-egg.private.v1";
function bytes(s: string) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function base64(data: Uint8Array) {
  let raw = "";
  for (const b of data) raw += String.fromCharCode(b);
  return btoa(raw);
}
async function keyFor(key: string) {
  return crypto.subtle.importKey("raw", bytes(key), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}
function validate(book: Book) {
  for (const field of [
    "notes",
    "reviews",
    "chats",
    "research",
    "investigations",
    "trials",
    "editions",
    "filings",
    "candidateDecisions",
    "editionReviews",
  ] as const) {
    const list = book[field];
    if (list === undefined && field !== "notes" && field !== "reviews")
      continue;
    if (!Array.isArray(list) || list.some((x) => !x || typeof x !== "object"))
      throw Error();
  }
  if (
    book.watch &&
    (!Array.isArray(book.watch) ||
      book.watch.some((x) => typeof x !== "string"))
  )
    throw Error();
  return book;
}
export async function readBook(key: string, stable?: string) {
  const raw = localStorage.getItem(slot);
  const empty: Book = { notes: [], reviews: [] };
  if (!raw) return { book: empty, raw };
  const { iv, cipher, version } = JSON.parse(raw);
  if (version === 2 && !stable) throw Error();
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes(iv) },
    await keyFor(version === 2 ? stable! : key),
    bytes(cipher),
  );
  const book: Book = JSON.parse(new TextDecoder().decode(plain));
  if (
    !Array.isArray(book.notes) ||
    !Array.isArray(book.reviews) ||
    (book.chats !== undefined && !Array.isArray(book.chats))
  )
    throw Error();
  validate(book);
  if (stable && !version) {
    const saved = await saveBook(key, book, raw, stable);
    return { book, raw: saved };
  }
  return { book, raw };
}
export async function saveBook(
  key: string,
  book: Book,
  previous: string | null,
  stable?: string,
) {
  validate(book);
  const material = await keyFor(stable ?? key);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const buf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    material,
    new TextEncoder().encode(JSON.stringify(book)),
  );
  const verify = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    material,
    buf,
  );
  if (new TextDecoder().decode(verify) !== JSON.stringify(book)) throw Error();
  const raw = JSON.stringify({
    version: stable ? 2 : undefined,
    iv: base64(iv),
    cipher: base64(new Uint8Array(buf)),
  });
  const commit = () => {
    if (localStorage.getItem(slot) !== previous) throw Error();
    if (previous && stable && !JSON.parse(previous).version)
      localStorage.setItem(slot + ".rollback", previous);
    localStorage.setItem(slot, raw);
    return raw;
  };
  return navigator.locks ? navigator.locks.request(slot, commit) : commit();
}
async function recoveryKey(pass: string, salt: Uint8Array<ArrayBuffer>) {
  if (pass.trim().length < 16) throw Error();
  const seed = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
    seed,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
const aad = new TextEncoder().encode("Golden Egg recovery v1");
export async function backup(book: Book, pass: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad },
    await recoveryKey(pass, salt),
    new TextEncoder().encode(JSON.stringify(validate(book))),
  );
  return JSON.stringify({
    format: "golden-egg-recovery-1",
    salt: base64(salt),
    iv: base64(iv),
    cipher: base64(new Uint8Array(cipher)),
  });
}
export async function recover(text: string, pass: string): Promise<Book> {
  const row = JSON.parse(text);
  if (
    row.format !== "golden-egg-recovery-1" ||
    bytes(row.iv).length !== 12 ||
    bytes(row.salt).length !== 16
  )
    throw Error();
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes(row.iv), additionalData: aad },
    await recoveryKey(pass, bytes(row.salt)),
    bytes(row.cipher),
  );
  return validate(JSON.parse(new TextDecoder().decode(plain)));
}
export function merged(a: Book, b: Book): Book {
  function join<T extends { created?: string; added?: string; id?: string }>(
    x: T[] = [],
    y: T[] = [],
  ) {
    const all = new Map<string, T>();
    for (const r of [...x, ...y]) {
      const id = r.id ?? JSON.stringify(r);
      if (all.has(id) && JSON.stringify(all.get(id)) !== JSON.stringify(r))
        throw Error();
      all.set(id, r);
    }
    return [...all.values()].sort((x, y) =>
      (y.created ?? y.added ?? "").localeCompare(x.created ?? x.added ?? ""),
    );
  }
  return {
    notes: join(a.notes, b.notes),
    reviews: join(a.reviews, b.reviews),
    chats: join(a.chats, b.chats),
    research: join(a.research, b.research),
    investigations: join(a.investigations, b.investigations),
    trials: join(a.trials, b.trials),
    editions: join(a.editions, b.editions),
    filings: join(a.filings, b.filings),
    candidateDecisions: join(a.candidateDecisions, b.candidateDecisions),
    editionReviews: join(a.editionReviews, b.editionReviews),
    watch: [...new Set([...(a.watch ?? []), ...(b.watch ?? [])])],
  };
}
