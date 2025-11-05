import type { NextApiRequest, NextApiResponse } from "next";

const DJANGO_URL = process.env.DJANGO_API_URL; 

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ success: false, error: "Method Not Allowed" });
  }

  if (!DJANGO_URL) {
    return res.status(500).json({ success: false, error: "Server misconfiguration: DJANGO_API_URL not set" });
  }

  try {
    const forwardHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    };

    // Forward authorization / cookies if present so Django can authenticate the request
    if (req.headers.authorization) forwardHeaders.Authorization = req.headers.authorization;
    if (req.headers.cookie) forwardHeaders.Cookie = req.headers.cookie;

    // Adjust the Django path to match your API. This assumes Django exposes a GET endpoint at:
    //    /api/volunteer-entries/
    // which returns a JSON array of volunteer entries.
    const djangoResp = await fetch(`${DJANGO_URL.replace(/\/$/, "")}/api/volunteer-entries/`, {
      method: "GET",
      headers: forwardHeaders,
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
    console.error("Error fetching volunteer entries from Django:", err);
    return res.status(502).json({ success: false, error: "Bad Gateway", detail: err?.message ?? String(err) });
  }
}
