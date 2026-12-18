import { NextResponse } from "next/server";

/** No Aria paid runtime is admitted on this installation branch. In particular
 * this route cannot proxy a preview request to Azure or NFC's business APIs. */
function disabled() {
  return NextResponse.json({ error: { code: "VOICE_DISABLED", message: "Voice activation is not available yet." } }, { status: 403, headers: { "Cache-Control": "no-store" } });
}
export const GET = disabled;
export const POST = disabled;
export const PUT = disabled;
export const PATCH = disabled;
export const DELETE = disabled;
export const OPTIONS = disabled;
