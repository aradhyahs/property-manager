import { gmailClientSecret, type ReminderEnv } from "../db/rent-reminders";

export type GoogleUser = { email: string; name: string };

type GoogleAuthEnv = ReminderEnv & {
  PROPERTYOS_OWNER_EMAIL?: string;
};

const STATE_COOKIE = "propertyos_google_oauth";
const SESSION_COOKIE = "propertyos_google_session";
const SESSION_MAX_AGE = 60 * 60 * 12;

function base64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, item => item.charCodeAt(0));
}

function cookie(request: Request, name: string) {
  const part = request.headers.get("cookie")?.split(";").map(value => value.trim()).find(value => value.startsWith(`${name}=`));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : "";
}

function randomValue() {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

async function digest(value: string) {
  return base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

async function signingKey(env: GoogleAuthEnv) {
  if (!env.GMAIL_TOKEN_CIPHER_KEY) return null;
  return crypto.subtle.importKey("raw", new TextEncoder().encode(`PropertyOS Google session v1:${env.GMAIL_TOKEN_CIPHER_KEY}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function sign(env: GoogleAuthEnv, payload: string) {
  const key = await signingKey(env);
  if (!key) return "";
  return base64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload))));
}

function ownerEmail(env: GoogleAuthEnv) {
  return (env.PROPERTYOS_OWNER_EMAIL || "abheemh@gmail.com").trim().toLowerCase();
}

export async function googleEnvironment(): Promise<GoogleAuthEnv> {
  const { env } = await import("cloudflare:workers");
  return env as unknown as GoogleAuthEnv;
}

export async function googleClientSecret(env: GoogleAuthEnv) {
  // This uses the existing encrypted Google client secret already stored for
  // PropertyOS Gmail. The login request itself only asks Google for identity
  // (OpenID, email and profile), never mailbox access.
  // Earlier versions saved this under the authenticated email, while later
  // versions use the stable internal owner record. Support both securely.
  return await gmailClientSecret(env, ownerEmail(env)) || await gmailClientSecret(env, "owner@propertyos.local");
}

export async function isGoogleLoginConfigured(env: GoogleAuthEnv) {
  return Boolean(env.GMAIL_CLIENT_ID && await googleClientSecret(env) && env.GMAIL_TOKEN_CIPHER_KEY);
}

export async function createGoogleOAuthState(env: GoogleAuthEnv) {
  const state = randomValue();
  const verifier = randomValue();
  const challenge = await digest(verifier);
  return { state, verifier, challenge, cookie: `${STATE_COOKIE}=${encodeURIComponent(JSON.stringify({ state, verifier }))}; Path=/api/auth/google; HttpOnly; Secure; SameSite=Lax; Max-Age=600` };
}

export function readGoogleOAuthState(request: Request) {
  try { return JSON.parse(cookie(request, STATE_COOKIE)) as { state?: string; verifier?: string }; } catch { return {}; }
}

export function clearGoogleOAuthState() {
  return `${STATE_COOKIE}=; Path=/api/auth/google; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function createGoogleSession(env: GoogleAuthEnv, user: GoogleUser) {
  const body = base64Url(new TextEncoder().encode(JSON.stringify({ email: user.email.toLowerCase(), name: user.name || "Abhee", exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE })));
  const signature = await sign(env, body);
  if (!signature) throw new Error("Secure Google session storage is not configured");
  return `${SESSION_COOKIE}=${body}.${signature}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}`;
}

export function clearGoogleSession() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function getGoogleUser(request: Request, env: GoogleAuthEnv): Promise<GoogleUser | null> {
  const raw = cookie(request, SESSION_COOKIE);
  const [body, signature] = raw.split(".");
  if (!body || !signature) return null;
  const key = await signingKey(env);
  if (!key || !await crypto.subtle.verify("HMAC", key, fromBase64Url(signature), new TextEncoder().encode(body))) return null;
  try {
    const value = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as { email?: string; name?: string; exp?: number };
    if (!value.email || !value.exp || value.exp < Math.floor(Date.now() / 1000) || value.email.toLowerCase() !== ownerEmail(env)) return null;
    return { email: value.email.toLowerCase(), name: value.name || "Abhee" };
  } catch { return null; }
}

export function allowedGoogleEmail(env: GoogleAuthEnv) {
  return ownerEmail(env);
}
