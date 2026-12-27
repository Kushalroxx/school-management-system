import { defineConfig } from "drizzle-kit"

export default defineConfig({
  schema: "./lib/db/schema.ts",
  dialect: "sqlite",
  dbCredentials: {
    url: "./.wrangler/state/v3/d1/miniflare-D1DatabaseObject/90da51f249bfa52f93fd28d99f1040b089377411ad74154318f17048971adc24.sqlite",
  },
})