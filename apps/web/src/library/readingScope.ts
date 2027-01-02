import { api } from "../api";
import { LANG, LIB, SHELF } from "../i18n";

/** A profile may only be supplied by an already confirmed context, never inferred from storage. */
export type ReadingIdentity = { kind: "device" } | { kind: "profile"; id: string };
export function readingNamespace(shelf: string, lang: string, identity: ReadingIdentity): string {
  const owner = identity.kind === "profile" && identity.id ? ["profile",identity.id] : ["device"];
  return "mdb:iol:reading:v3:" + encodeURIComponent(JSON.stringify([shelf,lang,...owner]));
}
// LibraryApp does not currently have an authenticated profile context. Do not
// request one or import the app's old device-wide reading records.
const identity: ReadingIdentity = {kind:"device"};
export const libraryReadingNamespace = (): string | null => LIB ? readingNamespace(SHELF,LANG,identity) : null;

/** The same immutable address already used by the reader; no network request. */
export function readingEdition(work: string): string | null {
  if (!LIB || !work) return null;
  const address = api(`/books/${work}/toc`);
  return /^\/media\/library\/app\/[a-z]+\/(?:ru|en|bn|sa)\/[0-9a-f]{10}\/toc\.json$/.test(address) ? address : null;
}
export function editionRecordKey(work: string): string | null {
  const edition = readingEdition(work);
  return edition ? JSON.stringify([work,edition]) : null;
}
export const readingRefKey = (ref: string): string => JSON.stringify(ref);
export function readingAnchorKey(kind: string, work: string, ref: string): string | null {
  const scope = libraryReadingNamespace(), edition = readingEdition(work);
  return scope && edition ? scope + ":" + encodeURIComponent(JSON.stringify([kind,work,edition,ref])) : null;
}
