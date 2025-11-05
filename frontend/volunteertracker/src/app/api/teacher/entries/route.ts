import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const backend = process.env.BACKEND_URL;
  if (!backend) {
    return NextResponse.json({ error: "BACKEND_URL not set" }, { status: 500 });
  }
  const status = new URL(req.url).searchParams.get("status") || "all";
  const url = `${backend}/api/teacher/entries/?status=${encodeURIComponent(status)}`;

  try {
    const r = await fetch(url, { method: "GET", headers: { Accept: "application/json" }, cache: "no-store" });
    const data = await r.json();
    return NextResponse.json(data, { status: r.status });
  } catch {
    return NextResponse.json({ error: "Failed to reach backend" }, { status: 502 });
  }
}
