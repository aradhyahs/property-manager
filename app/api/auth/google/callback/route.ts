import { allowedGoogleEmail, clearGoogleOAuthState, createGoogleSession, googleClientSecret, googleEnvironment, readGoogleOAuthState } from "../../../../google-auth";

export const dynamic = "force-dynamic";

function finish(request: Request, reason: string, cookie: string) {
  const url = new URL("/", request.url);
  url.searchParams.set("signin", reason);
  return new Response(null, { status: 302, headers: { Location: url.toString(), "Set-Cookie": cookie } });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const saved = readGoogleOAuthState(request);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (url.searchParams.get("error") || !code || !state || state !== saved.state || !saved.verifier) return finish(request, "cancelled", clearGoogleOAuthState());

  const env = await googleEnvironment();
  const clientSecret = await googleClientSecret(env);
  if (!env.GMAIL_CLIENT_ID || !clientSecret) return finish(request, "setup", clearGoogleOAuthState());
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: env.GMAIL_CLIENT_ID, client_secret: clientSecret, redirect_uri: `${url.origin}/api/auth/google/callback`, grant_type: "authorization_code", code_verifier: saved.verifier }),
  });
  const token = await tokenResponse.json() as { id_token?: string };
  if (!tokenResponse.ok || !token.id_token) return finish(request, "failed", clearGoogleOAuthState());
  const identityResponse = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token.id_token)}`);
  const identity = await identityResponse.json() as { aud?: string; iss?: string; email?: string; email_verified?: string; name?: string };
  const validIssuer = identity.iss === "https://accounts.google.com" || identity.iss === "accounts.google.com";
  if (!identityResponse.ok || identity.aud !== env.GMAIL_CLIENT_ID || !validIssuer || identity.email_verified !== "true" || identity.email?.toLowerCase() !== allowedGoogleEmail(env)) return finish(request, "not-allowed", clearGoogleOAuthState());
  const session = await createGoogleSession(env, { email: identity.email, name: identity.name || "Abhee" });
  const headers = new Headers({ Location: new URL("/?signin=success", request.url).toString() });
  headers.append("Set-Cookie", clearGoogleOAuthState());
  headers.append("Set-Cookie", session);
  return new Response(null, { status: 302, headers });
}
