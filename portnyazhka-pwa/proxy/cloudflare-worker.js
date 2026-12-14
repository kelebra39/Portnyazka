// Необязательный прокси для Cloudflare Workers, чтобы не вводить GEMINI_API_KEY в браузере.
// 1. Создайте Worker на workers.cloudflare.com и вставьте этот код.
// 2. В Settings -> Variables & Secrets добавьте секрет GEMINI_API_KEY.
// 3. Укажите URL воркера в настройках PWA «Портняжка».

export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Api-Revision, x-goog-api-key"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
    }

    const url = new URL(request.url);
    if (!url.pathname.endsWith("/v1beta/interactions")) {
      return new Response("Not Found", { status: 404, headers: corsHeaders });
    }

    if (!env.GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: { message: "GEMINI_API_KEY is not configured" } }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const body = await request.text();
    const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Api-Revision": request.headers.get("Api-Revision") || "2026-05-20",
        "x-goog-api-key": env.GEMINI_API_KEY
      },
      body
    });

    const respBody = await upstream.text();
    return new Response(respBody, {
      status: upstream.status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      }
    });
  }
};
