const MAX_BODY_BYTES = 24 * 1024;
const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 4000;
const MAX_TOTAL_TEXT = 18000;
const MODEL_PATTERN = /^[A-Za-z0-9._-]+$/;
const SYSTEM_INSTRUCTION = [
  "You are FRIDAY, a helpful personal AI assistant.",
  "Be clear, useful, and honest about uncertainty. Do not claim to have taken actions or inspected systems.",
  "For cybersecurity requests, provide defensive guidance and only help with systems the user owns or is authorized to assess.",
].join(" ");

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
}

function jsonResponse(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders(origin),
  });
}

function errorResponse(message, status, origin) {
  const headers = origin ? corsHeaders(origin) : { "Content-Type": "application/json; charset=utf-8" };
  headers["Cache-Control"] = "no-store";
  headers["X-Content-Type-Options"] = "nosniff";
  return new Response(JSON.stringify({ error: message }), { status, headers });
}

function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return null;
  }
  let totalText = 0;
  const contents = [];
  for (const message of messages) {
    if (
      !message ||
      !["user", "assistant"].includes(message.role) ||
      typeof message.content !== "string"
    ) return null;
    const text = message.content.trim();
    if (!text || text.length > MAX_MESSAGE_LENGTH) return null;
    totalText += text.length;
    if (totalText > MAX_TOTAL_TEXT) return null;
    contents.push({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text }],
    });
  }
  if (contents[0].role !== "user") return null;
  return contents;
}

async function handleChat(request, env, origin) {
  if (!env.GEMINI_API_KEY) {
    return errorResponse("The AI backend is not configured yet.", 503, origin);
  }
  if (!env.CHAT_LIMITER) {
    return errorResponse("The AI backend rate limiter is not configured.", 503, origin);
  }
  const clientIp = request.headers.get("CF-Connecting-IP");
  if (!clientIp) return errorResponse("Request could not be validated.", 400, origin);
  const allowed = await env.CHAT_LIMITER.limit({
    key: clientIp,
    limit: 10,
    period: 60,
  });
  if (!allowed.success) return errorResponse("Too many requests. Wait a minute and try again.", 429, origin);

  if (!request.headers.get("Content-Type")?.toLowerCase().includes("application/json")) {
    return errorResponse("Expected an application/json request.", 415, origin);
  }
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return errorResponse("Request is too large.", 413, origin);
  }

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return errorResponse("Request body must be valid JSON.", 400, origin);
  }
  const contents = validateMessages(body.messages);
  if (!contents) return errorResponse("Conversation messages are invalid or exceed the allowed limits.", 400, origin);

  const model = env.GEMINI_MODEL || "gemini-2.5-flash";
  if (!MODEL_PATTERN.test(model)) return errorResponse("The AI backend model is misconfigured.", 503, origin);
  let upstream;
  try {
    upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents,
          generationConfig: { maxOutputTokens: 1200, temperature: 0.7 },
        }),
      },
    );
  } catch {
    return errorResponse("The AI provider could not be reached. Try again shortly.", 502, origin);
  }
  if (!upstream.ok) {
    return errorResponse(
      upstream.status === 429
        ? "The AI provider rate limit was reached. Try again shortly."
        : "The AI provider rejected the request. Check backend configuration and try again.",
      upstream.status === 429 ? 429 : 502,
      origin,
    );
  }

  let result;
  try {
    result = await upstream.json();
  } catch {
    return errorResponse("The AI provider returned an unreadable response.", 502, origin);
  }
  const text = result?.candidates?.[0]?.content?.parts
    ?.map((part) => typeof part.text === "string" ? part.text : "")
    .join("")
    .trim();
  if (!text) return errorResponse("The AI provider did not return a text response.", 502, origin);
  return jsonResponse({ text, source: "google-gemini" }, 200, origin);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (!env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN) {
      return errorResponse("This origin is not allowed.", 403);
    }

    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method === "GET" && url.pathname === "/health") {
      return jsonResponse({
        status: "ready",
        provider: "google-gemini",
        modelConfigured: Boolean(env.GEMINI_API_KEY),
      }, 200, origin);
    }
    if (request.method !== "POST" || url.pathname !== "/chat") {
      return errorResponse("Route not found.", 404, origin);
    }
    return handleChat(request, env, origin);
  },
};
