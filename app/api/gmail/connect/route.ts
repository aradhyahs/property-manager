export const dynamic = "force-dynamic";

async function environment() {
  const { env } = await import("cloudflare:workers");
  return env as unknown as { GMAIL_CLIENT_ID?: string };
}

function randomValue() {
  const value = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export async function GET(request: Request) {
  const { getGoogleUser, googleEnvironment } = await import("../../../google-auth");
  if (!await getGoogleUser(request, await googleEnvironment())) return Response.redirect(new URL("/", request.url), 302);
  const env = await environment();
  if (!env.GMAIL_CLIENT_ID) return Response.json({ error: "Gmail client ID is not configured." }, { status: 503 });
  const url = new URL(request.url);
  const state = randomValue();
  const verifier = randomValue();
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const challenge = btoa(String.fromCharCode(...hash)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  const redirectUri = `${url.origin}/api/gmail/callback`;
  const authorise = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorise.search = new URLSearchParams({
    client_id: env.GMAIL_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/gmail.send",
    access_type: "offline",
    prompt: "consent",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorise.toString(),
      "Set-Cookie": `propertyos_gmail_oauth=${encodeURIComponent(JSON.stringify({ state, verifier }))}; Path=/api/gmail; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}
