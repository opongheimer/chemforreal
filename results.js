// api/results.js
// Vercel serverless function — proxies all requests to Google Apps Script
// This solves CORS issues and lets both teachers access the same Google Sheet

const SHEET_URL = "https://script.google.com/macros/s/AKfycbynO7oFhNhoQmC_ltc5aJgkBjDlx0yyjbGycc_wNB3E_dqwcDx950RSvotzEdJHW5ro/exec";

export default async function handler(req, res) {
  // CORS headers — allow requests from any origin
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  // ── POST: Student submits result ────────────────────────────────────────
  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);

      const response = await fetch(SHEET_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body,
      });

      // Google Apps Script always returns 200 — if fetch didn't throw, it worked
      return res.status(200).json({ success: true });
    } catch (err) {
      console.error("POST to Sheets failed:", err.message);
      return res.status(500).json({ error: "Failed to save to Google Sheets", detail: err.message });
    }
  }

  // ── GET: Teacher loads results OR check duplicate email ─────────────────
  if (req.method === "GET") {
    try {
      const check = req.query && req.query.check;
      const url = check
        ? `${SHEET_URL}?check=${encodeURIComponent(check)}`
        : SHEET_URL;

      const response = await fetch(url);
      const text = await response.text();

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        return res.status(502).json({ error: "Invalid response from Google Sheets", raw: text });
      }

      return res.status(200).json(data);
    } catch (err) {
      console.error("GET from Sheets failed:", err.message);
      return res.status(500).json({ error: "Failed to fetch from Google Sheets", detail: err.message });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
