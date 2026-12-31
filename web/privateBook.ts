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
export async function readBook(key: string) {
  const raw = localStorage.getItem(slot);
  const empty: Book = { notes: [], reviews: [] };
  if (!raw) return { book: empty, raw };
  const { iv, cipher } = JSON.parse(raw);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: bytes(iv) },
    await keyFor(key),
    bytes(cipher),
  );
  const book: Book = JSON.parse(new TextDecoder().decode(plain));
  if (
    !Array.isArray(book.notes) ||
    !Array.isArray(book.reviews) ||
    (book.chats !== undefined && !Array.isArray(book.chats))
  )
    throw Error();
  return { book, raw };
}
export async function saveBook(
  key: string,
  book: Book,
  previous: string | null,
) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const buf = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await keyFor(key),
    new TextEncoder().encode(JSON.stringify(book)),
  );
  const raw = JSON.stringify({
    iv: base64(iv),
    cipher: base64(new Uint8Array(buf)),
  });
  const commit = () => {
    if (localStorage.getItem(slot) !== previous) throw Error();
    localStorage.setItem(slot, raw);
    return raw;
  };
  return navigator.locks ? navigator.locks.request(slot, commit) : commit();
}
