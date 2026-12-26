import type { NextRequest } from "next/server"
import { createRouteHandler } from "uploadthing/next"

import { getUploadThingRouteConfig } from "@/lib/uploadthing/runtime"
import { uploadRouter } from "./core"

export const dynamic = "force-dynamic"

let handlers:
  | {
      GET: (request: NextRequest) => Promise<Response>
      POST: (request: NextRequest) => Promise<Response>
    }
  | undefined

function getHandlers() {
  handlers ??= createRouteHandler({
    router: uploadRouter,
    config: getUploadThingRouteConfig(),
  })
  return handlers
}

export function GET(request: NextRequest) {
  return getHandlers().GET(request)
}

export function POST(request: NextRequest) {
  return getHandlers().POST(request)
}
