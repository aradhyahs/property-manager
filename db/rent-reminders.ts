export type D1Statement = {
  bind(...values: unknown[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ success?: boolean }>;
};

export type ReminderD1 = {
  prepare(query: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown>;
};

export type ReminderEnv = {
  DB: ReminderD1;
  GMAIL_CLIENT_ID?: string;
  GMAIL_CLIENT_SECRET?: string;
  GMAIL_TOKEN_CIPHER_KEY?: string;
};

export const reminderSchema = [
  `CREATE TABLE IF NOT EXISTS rent_reminder_settings (
    portfolio_id INTEGER PRIMARY KEY,
    enabled INTEGER NOT NULL DEFAULT 0,
    sender_name TEXT NOT NULL DEFAULT 'PropertyOS',
    reply_to TEXT NOT NULL DEFAULT '',
    email_subject TEXT NOT NULL DEFAULT 'Rent reminder — {{rent}} due {{due_date}}',
    email_body TEXT NOT NULL DEFAULT 'Dear {{tenant_name}},\n\nThis is a friendly reminder that your rent of {{rent}} for {{property}} is due {{timing}}, on {{due_date}}.\n\nPlease use your usual payment method. If you have already arranged payment, no action is needed.\n\nKind regards,\n{{sender_name}}',
    five_day_enabled INTEGER NOT NULL DEFAULT 1,
    one_day_enabled INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS rent_reminder_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER NOT NULL,
    tenancy_client_id INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    days_before INTEGER NOT NULL,
    recipient_email TEXT NOT NULL,
    provider_id TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL,
    sent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    error_message TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (portfolio_id) REFERENCES portfolios(id) ON DELETE CASCADE,
    UNIQUE(portfolio_id, tenancy_client_id, due_date, days_before)
  )`,
  `CREATE INDEX IF NOT EXISTS rent_reminder_log_portfolio_idx
    ON rent_reminder_log(portfolio_id, sent_at)`,
  `CREATE TABLE IF NOT EXISTS gmail_connections (
    owner_email TEXT PRIMARY KEY,
    gmail_address TEXT NOT NULL,
    refresh_token_encrypted TEXT NOT NULL,
    connected_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS gmail_oauth_settings (
    owner_email TEXT PRIMARY KEY,
    client_secret_encrypted TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
];

export async function ensureReminderSchema(db: ReminderD1) {
  await db.batch(reminderSchema.map(statement => db.prepare(statement)));
  // Existing portfolios receive these columns the first time the upgraded app runs.
  try { await db.prepare("ALTER TABLE rent_reminder_settings ADD COLUMN email_subject TEXT NOT NULL DEFAULT 'Rent reminder — {{rent}} due {{due_date}}'").run(); } catch {}
  try { await db.prepare("ALTER TABLE rent_reminder_settings ADD COLUMN email_body TEXT NOT NULL DEFAULT 'Dear {{tenant_name}},\n\nThis is a friendly reminder that your rent of {{rent}} for {{property}} is due {{timing}}, on {{due_date}}.\n\nPlease use your usual payment method. If you have already arranged payment, no action is needed.\n\nKind regards,\n{{sender_name}}'").run(); } catch {}
}

export type DueTenancy = {
  owner_email: string;
  portfolio_id: number;
  portfolio_name: string;
  client_id: number;
  tenant_name: string;
  tenant_email: string;
  monthly_rent_pence: number;
  due_day: number;
  payment_status: string;
  property_name: string;
  unit_name: string;
  sender_name: string;
  reply_to: string;
  five_day_enabled: number;
  one_day_enabled: number;
  email_subject: string;
  email_body: string;
};

type GmailConnection = {
  owner_email: string;
  gmail_address: string;
  refresh_token_encrypted: string;
};

type GmailOAuthSettings = { client_secret_encrypted: string };

function dateOnly(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function validDueDate(year: number, month: number, dueDay: number) {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(Math.max(dueDay, 1), lastDay)));
}

function nextDueDate(today: Date, dueDay: number) {
  let due = validDueDate(today.getUTCFullYear(), today.getUTCMonth(), dueDay);
  if (due.getTime() < today.getTime()) {
    due = validDueDate(today.getUTCFullYear(), today.getUTCMonth() + 1, dueDay);
  }
  return due;
}

function pounds(pence: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);
}

export const defaultEmailSubject = "Rent reminder — {{rent}} due {{due_date}}";
export const defaultEmailBody = "Dear {{tenant_name}},\n\nThis is a friendly reminder that your rent of {{rent}} for {{property}} is due {{timing}}, on {{due_date}}.\n\nPlease use your usual payment method. If you have already arranged payment, no action is needed.\n\nKind regards,\n{{sender_name}}";

function escapeHtml(value: string) { return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function templateValue(value:string, tenancy:DueTenancy, due:Date, daysBefore:number) {
  const dueLabel = new Intl.DateTimeFormat("en-GB", { day:"numeric",month:"long",year:"numeric",timeZone:"UTC" }).format(due);
  const timing=daysBefore===1?"tomorrow":`in ${daysBefore} days`;
  return value.replace(/{{tenant_name}}/g,tenancy.tenant_name).replace(/{{rent}}/g,pounds(tenancy.monthly_rent_pence)).replace(/{{property}}/g,`${tenancy.property_name}${tenancy.unit_name?` · ${tenancy.unit_name}`:""}`).replace(/{{due_date}}/g,dueLabel).replace(/{{timing}}/g,timing).replace(/{{sender_name}}/g,tenancy.sender_name);
}

export function emailHtml(tenancy: DueTenancy, due: Date, daysBefore: number) {
  const dueLabel = new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(due);
  const body = templateValue(tenancy.email_body || defaultEmailBody, tenancy, due, daysBefore);
  const paragraphs = escapeHtml(body).split(/\n\s*\n/).map(p=>`<p style="line-height:1.65;margin:0 0 18px;white-space:pre-line">${p}</p>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#f4f7f5;color:#17352e;font-family:Arial,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:32px 16px">
      <table role="presentation" width="560" style="max-width:100%;background:#fff;border:1px solid #dce6e2;border-radius:16px;overflow:hidden">
        <tr><td style="padding:25px 30px;background:#173f36;color:#fff;font-size:20px;font-weight:700">${tenancy.sender_name}</td></tr>
        <tr><td style="padding:30px">
          ${paragraphs}
        </td></tr>
        <tr><td style="padding:18px 30px;background:#f4f7f5;color:#71817c;font-size:12px">Automated rent reminder sent securely by PropertyOS.</td></tr>
      </table>
    </td></tr></table>
  </body></html>`;
}

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/** RFC 2047 / MIME encoding keeps UTF-8 subjects and HTML reliable in Gmail. */
function mimeBase64(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function mimeHeader(value: string) { return `=?UTF-8?B?${mimeBase64(value)}?=`; }
function mimeBody(value: string) { return mimeBase64(value).match(/.{1,76}/g)?.join("\r\n") || ""; }

function fromBase64(value: string) {
  const binary = atob(value);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function cryptoKey(env: ReminderEnv) {
  if (!env.GMAIL_TOKEN_CIPHER_KEY) throw new Error("Secure Gmail storage is not configured");
  return crypto.subtle.importKey("raw", fromBase64(env.GMAIL_TOKEN_CIPHER_KEY), "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptGmailToken(env: ReminderEnv, token: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cryptoKey(env), new TextEncoder().encode(token)));
  const packed = new Uint8Array(iv.length + encrypted.length);
  packed.set(iv); packed.set(encrypted, iv.length);
  return toBase64Url(packed);
}

async function decryptGmailToken(env: ReminderEnv, value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const packed = fromBase64(padded);
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: packed.slice(0, 12) }, await cryptoKey(env), packed.slice(12));
  return new TextDecoder().decode(decrypted);
}

export async function gmailConnection(env: ReminderEnv, ownerEmail: string) {
  await ensureReminderSchema(env.DB);
  return env.DB.prepare("SELECT owner_email, gmail_address, refresh_token_encrypted FROM gmail_connections WHERE owner_email=?")
    .bind(ownerEmail).first<GmailConnection>();
}

export async function gmailClientSecret(env: ReminderEnv, ownerEmail: string) {
  if (env.GMAIL_CLIENT_SECRET) return env.GMAIL_CLIENT_SECRET;
  await ensureReminderSchema(env.DB);
  const saved = await env.DB.prepare("SELECT client_secret_encrypted FROM gmail_oauth_settings WHERE owner_email=?")
    .bind(ownerEmail).first<GmailOAuthSettings>();
  return saved ? decryptGmailToken(env, saved.client_secret_encrypted) : "";
}

export async function saveGmailClientSecret(env: ReminderEnv, ownerEmail: string, clientSecret: string) {
  await ensureReminderSchema(env.DB);
  await env.DB.prepare(`INSERT INTO gmail_oauth_settings (owner_email, client_secret_encrypted, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(owner_email) DO UPDATE SET client_secret_encrypted=excluded.client_secret_encrypted, updated_at=CURRENT_TIMESTAMP`)
    .bind(ownerEmail, await encryptGmailToken(env, clientSecret)).run();
}

async function gmailAccessToken(env: ReminderEnv, connection: GmailConnection) {
  const clientSecret = await gmailClientSecret(env, connection.owner_email);
  if (!env.GMAIL_CLIENT_ID || !clientSecret) throw new Error("Gmail connection is incomplete");
  const body = new URLSearchParams({
    client_id: env.GMAIL_CLIENT_ID,
    client_secret: clientSecret,
    refresh_token: await decryptGmailToken(env, connection.refresh_token_encrypted),
    grant_type: "refresh_token",
  });
  const response = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body });
  const result = await response.json() as { access_token?: string; error_description?: string };
  if (!response.ok || !result.access_token) throw new Error(result.error_description || "Gmail authorisation needs reconnecting");
  return result.access_token;
}

async function sendEmail(env: ReminderEnv, tenancy: DueTenancy, due: Date, daysBefore: number) {
  const connection = await gmailConnection(env, tenancy.owner_email);
  if (!connection) throw new Error("Connect Gmail before sending reminders");
  const dueLabel = new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(due);
  const headers = [
    `From: ${tenancy.sender_name} <${connection.gmail_address}>`,
    `To: ${tenancy.tenant_email}`,
    tenancy.reply_to ? `Reply-To: ${tenancy.reply_to}` : "",
    `Subject: ${mimeHeader(templateValue(tenancy.email_subject || defaultEmailSubject, tenancy, due, daysBefore))}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
  ].filter(Boolean);
  // Keep the required blank MIME separator between headers and message body.
  // Filtering the array after adding an empty line removes that separator.
  const raw = `${headers.join("\r\n")}\r\n\r\n${templateValue(tenancy.email_body || defaultEmailBody, tenancy, due, daysBefore)}`;
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      authorization: `Bearer ${await gmailAccessToken(env, connection)}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ raw: toBase64Url(new TextEncoder().encode(raw)) }),
  });
  const result = await response.json() as { id?: string; error?: { message?: string } };
  if (!response.ok) throw new Error(result.error?.message || "Gmail rejected the message");
  return result.id || "";
}

/** Sends a plain-text operational email from the portfolio owner's connected Gmail account. */
export async function sendGmailMessage(env: ReminderEnv, ownerEmail: string, message: { to: string; subject: string; body: string; replyTo?: string }) {
  const connection = await gmailConnection(env, ownerEmail);
  if (!connection) throw new Error("Connect Gmail before sending contractor emails");
  const clean = (value: string) => value.replace(/[\r\n]+/g, " ").trim();
  const recipient = clean(message.to);
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) throw new Error("Enter a valid contractor email address");
  const headers = [
    `From: PropertyOS <${connection.gmail_address}>`,
    `To: ${recipient}`,
    message.replyTo ? `Reply-To: ${clean(message.replyTo)}` : "",
    `Subject: ${mimeHeader(clean(message.subject) || "PropertyOS maintenance request")}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
  ].filter(Boolean);
  const raw = `${headers.join("\r\n")}\r\n\r\n${message.body.trim()}`;
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { authorization: `Bearer ${await gmailAccessToken(env, connection)}`, "content-type": "application/json" },
    body: JSON.stringify({ raw: toBase64Url(new TextEncoder().encode(raw)) }),
  });
  const result = await response.json() as { id?: string; error?: { message?: string } };
  if (!response.ok) throw new Error(result.error?.message || "Gmail rejected the contractor email");
  return result.id || "";
}

/** Sends a connection check only to the Gmail account the owner connected. */
export async function sendGmailTestEmail(env: ReminderEnv, ownerEmail: string) {
  const connection = await gmailConnection(env, ownerEmail);
  if (!connection) throw new Error("Connect Gmail before sending a test email");
  const raw = [
    `From: PropertyOS <${connection.gmail_address}>`, `To: ${connection.gmail_address}`,
    `Subject: ${mimeHeader("PropertyOS Gmail connection test")}`, "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"', "Content-Transfer-Encoding: base64", "",
    mimeBody("<p>Hello,</p><p>Your Gmail connection to <strong>PropertyOS</strong> is working correctly.</p><p>You can now use rent reminders when you are ready.</p>"),
  ].join("\r\n");
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { authorization: `Bearer ${await gmailAccessToken(env, connection)}`, "content-type": "application/json" },
    body: JSON.stringify({ raw: toBase64Url(new TextEncoder().encode(raw)) }),
  });
  const result = await response.json() as { error?: { message?: string } };
  if (!response.ok) throw new Error(result.error?.message || "Gmail rejected the test email");
  return connection.gmail_address;
}

export async function runDueRentReminders(env: ReminderEnv, at = new Date()) {
  await ensureReminderSchema(env.DB);
  const today = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate()));
  const rows = await env.DB.prepare(`SELECT
      t.portfolio_id, p.owner_email, p.name AS portfolio_name, t.client_id, t.tenant_name,
      t.tenant_email, t.monthly_rent_pence, t.due_day, t.payment_status,
      pr.name AS property_name, t.unit_name, s.sender_name, s.reply_to,
      s.five_day_enabled, s.one_day_enabled, s.email_subject, s.email_body
    FROM tenancies t
    JOIN portfolios p ON p.id=t.portfolio_id
    JOIN properties pr ON pr.id=t.property_id
    JOIN rent_reminder_settings s ON s.portfolio_id=t.portfolio_id
    WHERE s.enabled=1 AND pr.archived=0 AND t.tenant_email<>'' AND t.payment_status<>'Paid'`)
    .all<DueTenancy>();

  let sent = 0;
  let failed = 0;
  for (const tenancy of rows.results) {
    const due = nextDueDate(today, tenancy.due_day);
    const daysBefore = Math.round((due.getTime() - today.getTime()) / 86400000);
    if ((daysBefore === 5 && !tenancy.five_day_enabled) || (daysBefore === 1 && !tenancy.one_day_enabled)) continue;
    if (daysBefore !== 5 && daysBefore !== 1) continue;
    const dueDate = dateOnly(due);
    const existing = await env.DB.prepare(`SELECT id FROM rent_reminder_log
      WHERE portfolio_id=? AND tenancy_client_id=? AND due_date=? AND days_before=?`)
      .bind(tenancy.portfolio_id, tenancy.client_id, dueDate, daysBefore).first<{ id: number }>();
    if (existing) continue;
    try {
      const providerId = await sendEmail(env, tenancy, due, daysBefore);
      await env.DB.prepare(`INSERT INTO rent_reminder_log
        (portfolio_id, tenancy_client_id, due_date, days_before, recipient_email, provider_id, status)
        VALUES (?, ?, ?, ?, ?, ?, 'sent')`)
        .bind(tenancy.portfolio_id, tenancy.client_id, dueDate, daysBefore, tenancy.tenant_email, providerId).run();
      sent++;
    } catch (error) {
      failed++;
      await env.DB.prepare(`INSERT OR IGNORE INTO rent_reminder_log
        (portfolio_id, tenancy_client_id, due_date, days_before, recipient_email, status, error_message)
        VALUES (?, ?, ?, ?, ?, 'failed', ?)`)
        .bind(tenancy.portfolio_id, tenancy.client_id, dueDate, daysBefore, tenancy.tenant_email,
          error instanceof Error ? error.message.slice(0, 300) : "Unknown error").run();
    }
  }
  return { checked: rows.results.length, sent, failed };
}

export async function sendManualReminder(env: ReminderEnv, tenancy: DueTenancy) {
  const today = new Date();
  const due = nextDueDate(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())), tenancy.due_day);
  return sendEmail(env, tenancy, due, Math.max(1, Math.round((due.getTime() - today.getTime()) / 86400000)));
}
