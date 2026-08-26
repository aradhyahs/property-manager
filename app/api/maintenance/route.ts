import { sendGmailMessage, type ReminderEnv } from "../../../db/rent-reminders";
import { getGoogleUser, googleEnvironment } from "../../google-auth";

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
  const body = await request.json() as Record<string, unknown>;
  if (body.action !== "send-contractor-email") return Response.json({ error: "Unknown action." }, { status: 400 });
  const contractorEmail = String(body.contractorEmail || "").trim();
  const subject = String(body.subject || "").trim();
  const message = String(body.message || "").trim();
  if (!contractorEmail || !message) return Response.json({ error: "A contractor email address and message are required." }, { status: 400 });
  try {
    await sendGmailMessage(await environment(), identity(request), { to: contractorEmail, subject, body: message });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Contractor email could not be sent." }, { status: 503 });
  }
}
