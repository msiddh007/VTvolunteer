import type { NextApiRequest, NextApiResponse } from "next";

const DJANGO_URL = process.env.DJANGO_API_URL; 

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, error: "Method Not Allowed" });
  }

  if (!DJANGO_URL) {
    return res
      .status(500)
      .json({ success: false, error: "Server misconfiguration: DJANGO_API_URL not set" });
  }

  const { log_id, status, notes } = req.body ?? {};

  if (log_id == null || status == null) {
    return res.status(400).json({ success: false, error: "Missing required fields: log_id or status" });
  }

  try {
    const forwardHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    };

    // Forward authorization / cookies if present so Django can authenticate the request
    if (req.headers.authorization) forwardHeaders.Authorization = req.headers.authorization;
    if (req.headers.cookie) forwardHeaders.Cookie = req.headers.cookie;

    const djangoResp = await fetch(`${DJANGO_URL.replace(/\/$/, "")}/api/verify-volunteer-log/`, {
      method: "POST",
      headers: forwardHeaders,
      body: JSON.stringify({ log_id, status, notes }),
    });

    const text = await djangoResp.text();
    let data: any;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }

    return res.status(djangoResp.status).json(data);
  } catch (err: any) {
    console.error("Error forwarding to Django:", err);
    return res.status(502).json({ success: false, error: "Bad Gateway", detail: err?.message ?? String(err) });
  }
}