import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { createClient } from "@supabase/supabase-js";

function readPublicUrlFromEnvLocal() {
  try {
    const content = fs.readFileSync(path.resolve(process.cwd(), ".env.local"), "utf8");
    for (const line of content.split(/\r?\n/)) {
      const match = line.match(/^\s*VITE_SUPABASE_URL\s*=\s*(.+?)\s*$/);
      if (match) return match[1].replace(/^["']|["']$/g, "");
    }
  } catch {
    // Optional fallback only; SUPABASE_URL or VITE_SUPABASE_URL is preferred.
  }
  return "";
}

function promptHidden(label) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error("Set ADMIN_PASSWORD or run this script in an interactive terminal."));
      return;
    }
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    process.stdout.write(label);
    rl._writeToOutput = () => {};
    rl.question("", (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function findUserByEmail(supabase, email) {
  const target = email.toLowerCase();
  const perPage = 200;
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const user = data.users.find((candidate) => (candidate.email ?? "").toLowerCase() === target);
    if (user) return user;
    if (data.users.length < perPage) return null;
  }
}

async function main() {
  const emailArg = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
  const email = (process.env.ADMIN_EMAIL || emailArg || "").trim().toLowerCase();
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || readPublicUrlFromEnvLocal()).trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  if (!url) {
    throw new Error(
      "Supabase URL is missing. Set SUPABASE_URL or VITE_SUPABASE_URL, or keep VITE_SUPABASE_URL in .env.local.",
    );
  }
  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is required. Set it only in your local server-side shell environment; never put it in frontend code, VITE_* variables or Git.",
    );
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Provide the administrator email: node scripts/provision-admin.mjs admin@example.com");
  }

  const password = process.env.ADMIN_PASSWORD || (await promptHidden("Admin password: "));
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let user = await findUserByEmail(supabase, email);
  let created = false;

  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name: "Hammer Industrial Admin" },
    });
    if (error) throw error;
    user = data.user;
    created = true;
  } else {
    const { data, error } = await supabase.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
    });
    if (error) throw error;
    user = data.user ?? user;
  }

  const { data: existingProfile, error: profileSelectError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (profileSelectError) throw profileSelectError;

  if (existingProfile) {
    const { error } = await supabase
      .from("profiles")
      .update({ role: "ADMIN", active: true })
      .eq("id", user.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("profiles").insert({
      id: user.id,
      email: (user.email ?? email).toLowerCase(),
      name: user.user_metadata?.name || "Hammer Industrial Admin",
      role: "ADMIN",
      active: true,
    });
    if (error) throw error;
  }

  const { data: profile, error: verifyError } = await supabase
    .from("profiles")
    .select("id,email,role,active")
    .eq("id", user.id)
    .single();
  if (verifyError) throw verifyError;
  if (profile.role !== "ADMIN" || profile.active !== true) {
    throw new Error("Profile verification failed after update.");
  }

  console.log(`Admin account ready: ${profile.email}`);
  console.log(`User ID: ${profile.id}`);
  console.log(created ? "Created new Supabase Auth user and set password." : "Existing Supabase Auth user found; password updated.");
  console.log("Sign in at /admin-login.");
}

main().catch((error) => {
  console.error(`Provisioning failed: ${error?.message ?? "Unknown error"}`);
  process.exit(1);
});
