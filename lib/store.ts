import { put, list } from "@vercel/blob";

// Everything for one tester session lives under sessions/<id>/ in Vercel Blob:
// meta.json, pet.jpg, room.jpg, prompt.txt, v1.jpg, v1.review.json, v1.feedback.json, v2...
export const blobPath = (id: string, name: string) => `sessions/${id}/${name}`;

export async function putFile(id: string, name: string, data: Buffer | string, contentType: string) {
  const r = await put(blobPath(id, name), data, { access: "public", addRandomSuffix: false, contentType, allowOverwrite: true });
  return r.url;
}
export const putJson = (id: string, name: string, obj: unknown) => putFile(id, name, JSON.stringify(obj, null, 1), "application/json");

export async function getUrl(id: string, name: string): Promise<string | null> {
  const r = await list({ prefix: blobPath(id, name), limit: 1 });
  return r.blobs[0]?.url ?? null;
}
export async function fetchBuffer(url: string) {
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error(`fetch ${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
}
export async function fetchJson<T>(url: string): Promise<T | null> {
  const r = await fetch(url, { cache: "no-store" });
  return r.ok ? ((await r.json()) as T) : null;
}

/** Spend guard: count generated images across the whole test. */
export async function countImages(): Promise<number> {
  let n = 0, cursor: string | undefined;
  do {
    const r = await list({ prefix: "sessions/", cursor, limit: 1000 });
    n += r.blobs.filter((b) => /\/v\d+\.jpg$/.test(b.pathname)).length;
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return n;
}
export const maxImages = () => Number(process.env.MAX_IMAGES || 80);

export interface SessionIndex {
  id: string;
  files: Record<string, string>; // name -> url
  uploadedAt: string;
}
export async function listSessions(): Promise<SessionIndex[]> {
  const map = new Map<string, SessionIndex>();
  let cursor: string | undefined;
  do {
    const r = await list({ prefix: "sessions/", cursor, limit: 1000 });
    for (const b of r.blobs) {
      const [, id, name] = b.pathname.split("/");
      if (!id || !name) continue;
      const s = map.get(id) ?? { id, files: {}, uploadedAt: b.uploadedAt.toISOString() };
      s.files[name] = b.url;
      if (b.uploadedAt.toISOString() < s.uploadedAt) s.uploadedAt = b.uploadedAt.toISOString();
      map.set(id, s);
    }
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return [...map.values()].sort((a, b) => (a.uploadedAt < b.uploadedAt ? 1 : -1));
}
