// ============================================================================
// /api/fetch-doc.js  —  fetches a PUBLIC document URL server-side (avoids CORS)
// Returns the file as base64 so the browser can extract its text.
// Basic SSRF guard + size cap. Many tender portals require login and will not
// be fetchable; that is expected and handled gracefully on the client.
// ============================================================================

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }
  const { url } = req.body || {};
  if (!url || !/^https?:\/\//i.test(url)) {
    return res.status(400).json({ error: "Provide a valid http(s) URL." });
  }
  let host;
  try {
    host = new URL(url).hostname;
  } catch {
    return res.status(400).json({ error: "Invalid URL." });
  }
  // block obvious private / internal targets
  if (/^(localhost|127\.|10\.|0\.|169\.254\.|192\.168\.|::1)/i.test(host) || /\.local$/i.test(host)) {
    return res.status(400).json({ error: "That host is not allowed." });
  }
  try {
    const r = await fetch(url, { redirect: "follow", headers: { "User-Agent": "Bidsight/1.0" } });
    if (!r.ok) {
      return res.status(r.status).json({ error: `Could not fetch the file (${r.status}). The portal may require login.` });
    }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 8 * 1024 * 1024) {
      return res.status(413).json({ error: "File too large (max 8 MB)." });
    }
    const name = decodeURIComponent(new URL(url).pathname.split("/").pop() || "document");
    return res.status(200).json({
      name,
      contentType: r.headers.get("content-type") || "",
      base64: buf.toString("base64"),
    });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
