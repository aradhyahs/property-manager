import { clearGoogleSession } from "../../../../google-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return new Response(null, { status: 302, headers: { Location: new URL("/", request.url).toString(), "Set-Cookie": clearGoogleSession() } });
}
