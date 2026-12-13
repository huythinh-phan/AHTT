import "server-only";

import { parseServerEnv, type ServerEnv } from "@/lib/env-schema";

let cached: ServerEnv | undefined;

/** Server environment including secrets. Never import this from client code. */
export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
