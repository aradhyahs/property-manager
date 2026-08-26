import { createGoogleOAuthState, googleEnvironment, isGoogleLoginConfigured } from "../../../../google-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const env = await googleEnvironment();
  if (!await isGoogleLoginConfigured(env)) return Response.redirect(new URL("/?signin=setup", request.url), 302);
  const oauth = await createGoogleOAuthState(env);
  const url = new URL(request.url);
  const authorise = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorise.search = new URLSearchParams({
    client_id: env.GMAIL_CLIENT_ID || "",
    redirect_uri: `${url.origin}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state: oauth.state,
    code_challenge: oauth.challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return new Response(null, { status: 302, headers: { Location: authorise.toString(), "Set-Cookie": oauth.cookie } });
}
