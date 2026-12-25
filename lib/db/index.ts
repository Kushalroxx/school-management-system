import "server-only"

import Database from "better-sqlite3"
import { drizzle } from "drizzle-orm/better-sqlite3"
import path from "node:path"

import * as schema from "./schema"

const databasePath = path.resolve(
  /* turbopackIgnore: true */
  process.env.DATABASE_PATH ?? "./sqlite.db"
)
const sqlite = new Database(databasePath)

sqlite.pragma("foreign_keys = ON")
sqlite.pragma("journal_mode = WAL")
sqlite.pragma("busy_timeout = 5000")

export const db = drizzle(sqlite, {
  schema,
})
