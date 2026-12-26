import "server-only"

import { getCloudflareContext } from "@opennextjs/cloudflare"

type UploadThingRuntimeEnv = {
  UPLOADTHING_TOKEN?: string
  UPLOADTHING_CALLBACK_URL?: string
  BETTER_AUTH_URL?: string
}

function getRuntimeEnv(): UploadThingRuntimeEnv {
  try {
    const { env } = getCloudflareContext()
    return env as UploadThingRuntimeEnv
  } catch {
    return {}
  }
}

export function requireUploadThingToken() {
  const env = getRuntimeEnv()
  const token = env.UPLOADTHING_TOKEN ?? process.env.UPLOADTHING_TOKEN
  if (!token) {
    throw new Error(
      "UPLOADTHING_TOKEN is not configured. Add it to .dev.vars for local development or set it with `wrangler secret put UPLOADTHING_TOKEN` in production."
    )
  }
  return token
}

export function getUploadThingRouteConfig() {
  const env = getRuntimeEnv()
  const baseUrl = env.BETTER_AUTH_URL ?? process.env.BETTER_AUTH_URL
  const callbackUrl =
    env.UPLOADTHING_CALLBACK_URL ??
    process.env.UPLOADTHING_CALLBACK_URL ??
    (baseUrl ? `${baseUrl.replace(/\/+$/, "")}/api/uploadthing` : undefined)

  return {
    token: requireUploadThingToken(),
    ...(callbackUrl ? { callbackUrl } : {}),
  }
}
