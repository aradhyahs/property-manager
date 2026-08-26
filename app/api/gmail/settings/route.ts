import { saveGmailClientSecret, type ReminderEnv } from "../../../../db/rent-reminders";
import { getGoogleUser, googleEnvironment } from "../../../google-auth";

export const dynamic = "force-dynamic";

function identity(request: Request) {
  return request.headers.get("oai-authenticated-user-email") || "owner@propertyos.local";
}

async function environment(): Promise<ReminderEnv> {
  const { env } = await import("cloudflare:workers");
  return env as unknown as ReminderEnv;
}

export async function POST(request: Request) {
  if (!await getGoogleUser(request, await googleEnvironment())) return Response.json({ error: "Sign in with Google is required." }, { status: 401 });
  const body = await request.json() as { clientSecret?: string };
  const clientSecret = String(body.clientSecret || "").trim();
  if (!clientSecret) return Response.json({ error: "Enter the Google client secret." }, { status: 400 });
  await saveGmailClientSecret(await environment(), identity(request), clientSecret);
  return Response.json({ ok: true });
}
