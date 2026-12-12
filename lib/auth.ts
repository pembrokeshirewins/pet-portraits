import { NextResponse } from "next/server";

export function checkCode(code: unknown, env: "TESTER_CODE" | "ADMIN_CODE") {
  const want = process.env[env];
  if (!want) return NextResponse.json({ error: `${env} is not configured on the server` }, { status: 500 });
  if (typeof code !== "string" || code.trim().toLowerCase() !== want.trim().toLowerCase()) {
    return NextResponse.json({ error: "Wrong code" }, { status: 401 });
  }
  return null;
}

export const fail = (e: unknown, status = 500) =>
  NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status });
