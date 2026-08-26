import { defaultEmailBody, defaultEmailSubject, ensureReminderSchema, gmailConnection, sendGmailTestEmail, sendManualReminder, type DueTenancy, type ReminderD1, type ReminderEnv } from "../../../db/rent-reminders";
import { getGoogleUser, googleEnvironment } from "../../google-auth";

export const dynamic = "force-dynamic";

function identity(request: Request) {
  return request.headers.get("oai-authenticated-user-email") || "owner@propertyos.local";
}

async function environment(): Promise<ReminderEnv> {
  const { env } = await import("cloudflare:workers");
  return env as unknown as ReminderEnv;
}

async function portfolioId(db: ReminderD1, owner: string, portfolio: string) {
  return db.prepare("SELECT id FROM portfolios WHERE owner_email=? AND name=?")
    .bind(owner, portfolio).first<{ id: number }>();
}

export async function GET(request: Request) {
  if (!await getGoogleUser(request, await googleEnvironment())) return Response.json({ error: "Sign in with Google is required." }, { status: 401 });
  const env = await environment();
  await ensureReminderSchema(env.DB);
  const owner = identity(request);
  const portfolio = new URL(request.url).searchParams.get("portfolio") || "";
  const connected = Boolean(await gmailConnection(env, owner));
  const found = await portfolioId(env.DB, owner, portfolio);
  if (!found) return Response.json({ configured: connected, settings: null, history: [] });
  const settings = await env.DB.prepare(`SELECT enabled, sender_name AS senderName, reply_to AS replyTo, email_subject AS emailSubject, email_body AS emailBody,
      five_day_enabled AS fiveDayEnabled, one_day_enabled AS oneDayEnabled
    FROM rent_reminder_settings WHERE portfolio_id=?`).bind(found.id).first<Record<string, unknown>>();
  const history = await env.DB.prepare(`SELECT l.sent_at AS sentAt, l.recipient_email AS recipientEmail,
      l.days_before AS daysBefore, l.status, l.error_message AS errorMessage, t.tenant_name AS tenantName
    FROM rent_reminder_log l
    LEFT JOIN tenancies t ON t.portfolio_id=l.portfolio_id AND t.client_id=l.tenancy_client_id
    WHERE l.portfolio_id=? ORDER BY l.sent_at DESC LIMIT 20`).bind(found.id).all<Record<string, unknown>>();
  return Response.json({
    configured: connected,
    settings: settings || { enabled: 0, senderName: "PropertyOS", replyTo: "", emailSubject: defaultEmailSubject, emailBody: defaultEmailBody, fiveDayEnabled: 1, oneDayEnabled: 1 },
    history: history.results,
  });
}

export async function POST(request: Request) {
  if (!await getGoogleUser(request, await googleEnvironment())) return Response.json({ error: "Sign in with Google is required." }, { status: 401 });
  const env = await environment();
  await ensureReminderSchema(env.DB);
  const body = await request.json() as Record<string, unknown>;
  const portfolio = String(body.portfolio || "");
  const found = await portfolioId(env.DB, identity(request), portfolio);
  if (!found) return Response.json({ error: "Save the portfolio before configuring reminders." }, { status: 404 });

  if (body.action === "save") {
    if (body.enabled && !await gmailConnection(env, identity(request))) {
      return Response.json({ error: "Connect Gmail before switching reminders on." }, { status: 409 });
    }
    await env.DB.prepare(`INSERT INTO rent_reminder_settings
      (portfolio_id, enabled, sender_name, reply_to, email_subject, email_body, five_day_enabled, one_day_enabled, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(portfolio_id) DO UPDATE SET enabled=excluded.enabled, sender_name=excluded.sender_name,
      reply_to=excluded.reply_to, email_subject=excluded.email_subject, email_body=excluded.email_body, five_day_enabled=excluded.five_day_enabled,
      one_day_enabled=excluded.one_day_enabled, updated_at=CURRENT_TIMESTAMP`)
      .bind(found.id, body.enabled ? 1 : 0, String(body.senderName || "PropertyOS").trim(),
        String(body.replyTo || "").trim(), String(body.emailSubject || defaultEmailSubject).trim(), String(body.emailBody || defaultEmailBody).trim(), body.fiveDayEnabled ? 1 : 0, body.oneDayEnabled ? 1 : 0).run();
    return Response.json({ ok: true });
  }

  if (body.action === "send") {
    const tenancy = await env.DB.prepare(`SELECT t.portfolio_id, p.owner_email, p.name AS portfolio_name, t.client_id,
      t.tenant_name, t.tenant_email, t.monthly_rent_pence, t.due_day, t.payment_status,
      pr.name AS property_name, t.unit_name, COALESCE(s.sender_name, 'PropertyOS') AS sender_name,
      COALESCE(s.reply_to, '') AS reply_to, 1 AS five_day_enabled, 1 AS one_day_enabled
      , COALESCE(s.email_subject, 'Rent reminder — {{rent}} due {{due_date}}') AS email_subject,
      COALESCE(s.email_body, 'Dear {{tenant_name}},\n\nThis is a friendly reminder that your rent of {{rent}} for {{property}} is due {{timing}}, on {{due_date}}.\n\nPlease use your usual payment method. If you have already arranged payment, no action is needed.\n\nKind regards,\n{{sender_name}}') AS email_body
      FROM tenancies t JOIN portfolios p ON p.id=t.portfolio_id JOIN properties pr ON pr.id=t.property_id
      LEFT JOIN rent_reminder_settings s ON s.portfolio_id=t.portfolio_id
      WHERE t.portfolio_id=? AND t.client_id=?`)
      .bind(found.id, Number(body.tenancyId)).first<DueTenancy>();
    if (!tenancy || !tenancy.tenant_email) return Response.json({ error: "This tenancy has no email address." }, { status: 400 });
    try {
      await sendManualReminder(env, tenancy);
      return Response.json({ ok: true });
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Email could not be sent." }, { status: 503 });
    }
  }
  if (body.action === "test") {
    try {
      const recipient = await sendGmailTestEmail(env, identity(request));
      return Response.json({ ok: true, recipient });
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Test email could not be sent." }, { status: 503 });
    }
  }
  return Response.json({ error: "Unknown action." }, { status: 400 });
}
