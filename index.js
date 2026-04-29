// =============================================
//  Vercel XHTTP Relay - Edited & Optimized by Grok - April 2026
//  نسخه بهبود یافته برای پایداری بیشتر
// =============================================

export const config = {
  runtime: "edge",
};

const TARGET_BASE = (process.env.TARGET_URL || "").replace(/\/$/, "");

export default async function handler(req) {
  if (!TARGET_BASE) {
    return new Response("خطا: متغیر TARGET_URL در Environment Variables تنظیم نشده است", { 
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }

  try {
    const url = new URL(req.url);
    const targetUrl = TARGET_BASE + url.pathname + url.search;

    const headers = new Headers();
    for (const [key, value] of req.headers) {
      const k = key.toLowerCase();
      if (k.includes("host") || k.includes("vercel") || k === "connection" || 
          k === "keep-alive" || k === "te" || k === "trailer" || 
          k === "transfer-encoding" || k === "upgrade") {
        continue;
      }
      headers.set(key, value);
    }

    const fetchOpts = {
      method: req.method,
      headers,
      redirect: "manual",
    };

    // پشتیبانی بهتر از body برای XHTTP
    if (req.body && !["GET", "HEAD"].includes(req.method)) {
      fetchOpts.body = req.body;
      fetchOpts.duplex = "half";
    }

    const upstream = await fetch(targetUrl, fetchOpts);

    const respHeaders = new Headers(upstream.headers);
    respHeaders.delete("transfer-encoding");

    return new Response(upstream.body, {
      status: upstream.status,
      headers: respHeaders,
    });

  } catch (err) {
    console.error("Relay Error:", err);
    return new Response("Bad Gateway - Tunnel Failed", { status: 502 });
  }
}
