// Vercel version: Turso (SQLite) for data, Vercel Blob for photos. Used only when DEPLOY_TARGET=vercel.
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient, type Client, type InStatement } from "@libsql/client/web";
import { del, get, put } from "@vercel/blob";
import type { Database, Files, Statement } from "./platform.server";

const connect = (): Client => {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error("TURSO_DATABASE_URL is missing. Connect a Turso database to this Vercel project.");
  return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
};

class Query implements Statement {
  constructor(readonly client: Client, readonly sql: string, readonly args: (string | number | null)[] = []) {}
  bind(...v: (string | number | null)[]) { return new Query(this.client, this.sql, v); }
  get statement(): InStatement { return { sql: this.sql, args: this.args }; }
  private async rows<T>(): Promise<T[]> {
    const r = await this.client.execute(this.statement);
    // Plain objects, because rows are sent on to the browser.
    return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]])) as T);
  }
  async first<T>() { return (await this.rows<T>())[0] ?? null; }
  async all<T>() { return { results: await this.rows<T>() }; }
  async run() { return { meta: { changes: (await this.client.execute(this.statement)).rowsAffected } }; }
}

export function database(): Database {
  const client = connect();
  return {
    prepare: (sql) => new Query(client, sql),
    batch: (s) => client.batch((s as Query[]).map((q) => q.statement), "write"),
  };
}

export function files(): Files {
  return {
    put: (key, bytes, o) => put(key, new Blob([bytes as BlobPart]), { access: "private", contentType: o.httpMetadata.contentType, addRandomSuffix: false }),
    async get(key) {
      const r = await get(key, { access: "private" });
      return r && r.statusCode === 200 ? { body: r.stream, httpMetadata: { contentType: r.blob.contentType } } : null;
    },
    delete: (keys) => del(keys),
  };
}
// Vercel sets this itself, so a visitor can't fake it.
export const clientIp = () => getRequestHeader("x-real-ip") ?? "local";
