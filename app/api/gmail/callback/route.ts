import { encryptGmailToken, ensureReminderSchema, gmailClientSecret, type ReminderEnv } from "../../../../db/rent-reminders";
import { getGoogleUser, googleEnvironment } from "../../../google-auth";

export const dynamic = "force-dynamic";

function cookie(request: Request, name: string) {
  const entry = request.headers.get("cookie")?.split(";").map(item => item.trim()).find(item => item.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : "";
}

function identity(request: Request) {
  return request.headers.get("oai-authenticated-user-email") || "owner@propertyos.local";
}

async function environment(): Promise<ReminderEnv> {
  const { env } = await import("cloudflare:workers");
  return env as unknown as ReminderEnv;
}

function finish(request: Request, message: string, error = false) {
  const target = new URL("/", request.url);
  target.searchParams.set("gmail", error ? "error" : "connected");
  target.searchParams.set("message", message);
  return new Response(null, {
    status: 302,
    headers: {
      Location: target.toString(),
      "Set-Cookie": "propertyos_gmail_oauth=; Path=/api/gmail; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
    },
  });
}

export async function GET(request: Request) {
  if (!await getGoogleUser(request, await googleEnvironment())) return finish(request, "Sign in with Google before connecting Gmail.", true);
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  if (error) return finish(request, "Gmail connection was cancelled.", true);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  let saved: { state?: string; verifier?: string } = {};
  try { saved = JSON.parse(cookie(request, "propertyos_gmail_oauth")); } catch {}
  if (!code || !state || state !== saved.state || !saved.verifier) return finish(request, "The Gmail connection link expired. Please try again.", true);

  const env = await environment();
  const owner = identity(request);
  const clientSecret = await gmailClientSecret(env, owner);
  if (!env.GMAIL_CLIENT_ID || !clientSecret) return finish(request, "Gmail setup is incomplete. Add the client secret in PropertyOS, then try again.", true);
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GMAIL_CLIENT_ID,
      client_secret: clientSecret,
      redirect_uri: `${url.origin}/api/gmail/callback`,
      grant_type: "authorization_code",
      code_verifier: saved.verifier,
    }),
  });
  const token = await tokenResponse.json() as { refresh_token?: string; error_description?: string };
  if (!tokenResponse.ok || !token.refresh_token) return finish(request, token.error_description || "Google did not return a reusable Gmail connection.", true);

  await ensureReminderSchema(env.DB);
  await env.DB.prepare(`INSERT INTO gmail_connections (owner_email, gmail_address, refresh_token_encrypted, connected_at, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT(owner_email) DO UPDATE SET gmail_address=excluded.gmail_address, refresh_token_encrypted=excluded.refresh_token_encrypted, updated_at=CURRENT_TIMESTAMP`)
    .bind(owner, owner, await encryptGmailToken(env, token.refresh_token)).run();
  return finish(request, "Gmail connected. You can now enable automatic rent reminders.");
}
