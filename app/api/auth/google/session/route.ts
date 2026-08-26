import { getGoogleUser, googleEnvironment, isGoogleLoginConfigured } from "../../../../google-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const env = await googleEnvironment();
  return Response.json({ configured: await isGoogleLoginConfigured(env), user: await getGoogleUser(request, env) }, { headers: { "Cache-Control": "no-store" } });
}
