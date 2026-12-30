// Where the data lives. This file is the Cloudflare version (D1 and R2).
// Building with DEPLOY_TARGET=vercel swaps in platform-vercel.server.ts instead; nothing else changes.
import { getRequestHeader } from "@tanstack/react-start/server";
import { bindings } from "./bindings.server";

export type Statement = {
  bind(...v: (string | number | null)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes?: number } }>;
};
export type Database = { prepare(sql: string): Statement; batch(s: Statement[]): Promise<unknown> };
export type Files = {
  put(key: string, bytes: Uint8Array, o: { httpMetadata: { contentType: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: unknown; httpMetadata?: { contentType?: string } } | null>;
  delete(keys: string | string[]): Promise<unknown>;
};

export function database(): Database {
  const { DB } = bindings();
  if (!DB) throw new Error("Database binding is missing");
  return DB as unknown as Database;
}
export function files(): Files {
  const { STORAGE } = bindings();
  if (!STORAGE) throw new Error("Storage binding is missing");
  return STORAGE as unknown as Files;
}
export const clientIp = () => getRequestHeader("cf-connecting-ip") ?? "local";
