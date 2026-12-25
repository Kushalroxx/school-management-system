import { hashPassword } from "better-auth/crypto"
import { execFileSync } from "node:child_process"
import crypto from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"


if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed a development admin account in production.")
  process.exit(1)
}

const name = (process.env.SEED_ADMIN_NAME ?? "School Admin").trim()
const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@example.com")
  .trim()
  .toLowerCase()
const username = (process.env.SEED_ADMIN_USERNAME ?? "admin")
  .trim()
  .toLowerCase()
const password = process.env.SEED_ADMIN_PASSWORD ?? "Admin@12345678"

if (name.length < 2) {
  console.error("SEED_ADMIN_NAME must be at least 2 characters.")
  process.exit(1)
}
if (!email.includes("@")) {
  console.error("SEED_ADMIN_EMAIL must be a valid email address.")
  process.exit(1)
}
if (!/^[a-z0-9_.-]{3,32}$/.test(username)) {
  console.error(
    "SEED_ADMIN_USERNAME must be 3-32 characters (a-z, 0-9, _, ., -)."
  )
  process.exit(1)
}
if (password.length < 12 || password.length > 128) {
  console.error("SEED_ADMIN_PASSWORD must be between 12 and 128 characters.")
  process.exit(1)
}

function sqlString(value) {
  return `'${value.replaceAll("'", "''")}'`
}

const now = Math.floor(Date.now() / 1000)
const userId = crypto.randomUUID()
const accountRowId = crypto.randomUUID()
const passwordHash = await hashPassword(password)

const sql = `
INSERT INTO users (
  id,
  name,
  email,
  email_verified,
  image,
  username,
  display_username,
  role,
  banned,
  ban_reason,
  ban_expires,
  created_at,
  updated_at
) VALUES (
  ${sqlString(userId)},
  ${sqlString(name)},
  ${sqlString(email)},
  1,
  NULL,
  ${sqlString(username)},
  ${sqlString(username)},
  'admin',
  0,
  NULL,
  NULL,
  ${now},
  ${now}
)
ON CONFLICT(email) DO UPDATE SET
  name = excluded.name,
  username = excluded.username,
  display_username = excluded.display_username,
  role = 'admin',
  email_verified = 1,
  banned = 0,
  ban_reason = NULL,
  ban_expires = NULL,
  updated_at = excluded.updated_at;

INSERT INTO auth_accounts (
  id,
  account_id,
  provider_id,
  user_id,
  password,
  created_at,
  updated_at
)
SELECT
  ${sqlString(accountRowId)},
  id,
  'credential',
  id,
  ${sqlString(passwordHash)},
  ${now},
  ${now}
FROM users
WHERE lower(email) = lower(${sqlString(email)})
ON CONFLICT(provider_id, account_id) DO UPDATE SET
  password = excluded.password,
  updated_at = excluded.updated_at;
`

const tempFile = path.join(
  os.tmpdir(),
  `sms-seed-admin-${process.pid}-${Date.now()}.sql`
)
const wranglerBin = path.resolve(
  process.cwd(),
  "node_modules",
  "wrangler",
  "bin",
  "wrangler.js"
)

fs.writeFileSync(tempFile, sql, "utf8")

try {
  execFileSync(
    process.execPath,
    [wranglerBin, "d1", "execute", "DB", "--local", "--file", tempFile],
    { stdio: "inherit" }
  )
} finally {
  fs.rmSync(tempFile, { force: true })
}

console.log("")
console.log("Development admin user ready (local D1 only):")
console.log(`  Email:    ${email}`)
console.log(`  Username: ${username}`)
console.log(`  Password: ${password}`)
console.log("  Sign in:  /login")
