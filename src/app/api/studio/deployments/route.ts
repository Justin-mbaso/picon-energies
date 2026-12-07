import { NextResponse } from "next/server";
import { currentEditor } from "@/lib/studio/auth";
import { deploymentHistory, DeploymentHistoryError } from "@/lib/studio/deployment-history";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };

export async function GET() {
  if (!await currentEditor()) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers });
  try {
    return NextResponse.json(await deploymentHistory(), { headers });
  } catch (error) {
    const code = error instanceof DeploymentHistoryError ? error.code : "deployment_history_failed";
    const status = error instanceof DeploymentHistoryError ? error.status : 500;
    return NextResponse.json({ error: code }, { status, headers });
  }
}
