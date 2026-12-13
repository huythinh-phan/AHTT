// Runs a second local Supabase, separate from the development one, so browser tests never touch
// your own data. Usage: node scripts/e2e-stack.mjs start|reset|stop
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const command = process.argv[2];
if (!["start", "reset", "stop"].includes(command)) {
  console.error("Cách dùng: node scripts/e2e-stack.mjs start|reset|stop");
  process.exit(1);
}

const workdir = ".e2e";
const target = join(workdir, "supabase");
const supabase = (...args) =>
  execFileSync("node", ["node_modules/supabase/dist/supabase.js", ...args, "--workdir", workdir], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });

if (command !== "stop") {
  mkdirSync(target, { recursive: true });
  rmSync(join(target, "migrations"), { recursive: true, force: true });
  cpSync("supabase/migrations", join(target, "migrations"), { recursive: true });
  // Same config, other project name and ports (543xx → 553xx).
  const config = readFileSync("supabase/config.jsonc", "utf8")
    .replace('"project_id": "AHTT"', '"project_id": "AHTT-e2e"')
    .replace(/\b543(2\d)\b/g, "553$1")
    .replace('"inspector_port": 8083', '"inspector_port": 8093');
  writeFileSync(join(target, "config.jsonc"), config);
}

if (command === "stop") {
  supabase("stop", "--no-backup");
} else {
  const skip =
    "studio,storage-api,edge-runtime,postgres-meta,realtime,imgproxy,logflare,vector,mailpit,supavisor";
  if (command === "reset") supabase("db", "reset");
  else supabase("start", "-x", skip);
  const status = JSON.parse(supabase("status", "-o", "json"));
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: status.PUBLISHABLE_KEY ?? status.ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: status.SECRET_KEY ?? status.SERVICE_ROLE_KEY,
    CRON_SECRET: "e2e-only-cron-secret",
    NEXT_PUBLIC_SITE_URL: "http://localhost:3917",
  };
  writeFileSync(
    join(workdir, "env"),
    Object.entries(env)
      .map(([key, value]) => `${key}=${value}`)
      .join("\n"),
  );
  console.log(`Supabase thử nghiệm: ${status.API_URL}`);
}
