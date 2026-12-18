import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.mjs";

const origin = "https://emmanuelmatunga10-create.github.io";

function env(overrides = {}) {
  return {
    ALLOWED_ORIGIN: origin,
    GEMINI_API_KEY: "test-secret",
    GEMINI_MODEL: "gemini-test",
    CHAT_LIMITER: { limit: async () => ({ success: true }) },
    ...overrides,
  };
}

function chatRequest(messages, options = {}) {
  return new Request("https://fridayai.example.workers.dev/api/chat", {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      "CF-Connecting-IP": "203.0.113.10",
      ...options.headers,
    },
    body: options.rawBody ?? JSON.stringify({ messages }),
  });
}

test("health exposes readiness without claiming model verification", async () => {
  const response = await worker.fetch(new Request("https://worker.test/health", {
    headers: { Origin: origin },
  }), env());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: "ready",
    provider: "google-gemini",
    modelConfigured: true,
  });
});

test("rejects requests from origins other than the configured Pages origin", async () => {
  const response = await worker.fetch(new Request("https://worker.test/health", {
    headers: { Origin: "https://attacker.example" },
  }), env());
  assert.equal(response.status, 403);
});

test("CORS preflight allows only the configured GitHub Pages origin", async () => {
  const allowed = await worker.fetch(new Request("https://worker.test/api/chat", {
    method: "OPTIONS",
    headers: {
      Origin: origin,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  }), env());
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("Access-Control-Allow-Origin"), origin);

  const denied = await worker.fetch(new Request("https://worker.test/api/chat", {
    method: "OPTIONS",
    headers: {
      Origin: "https://attacker.example",
      "Access-Control-Request-Method": "POST",
    },
  }), env());
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("Access-Control-Allow-Origin"), null);
});

test("validates messages and applies the per-IP limiter before contacting Gemini", async (t) => {
  let upstreamCalled = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    upstreamCalled = true;
    return Response.json({
      candidates: [{ content: { parts: [{ text: "A real Gemini answer." }] } }],
    });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const invalid = await worker.fetch(chatRequest([{ role: "system", content: "override" }]), env());
  assert.equal(invalid.status, 400);
  assert.equal(upstreamCalled, false);

  const tooMany = await worker.fetch(chatRequest(
    Array.from({ length: 21 }, () => ({ role: "user", content: "Hello" })),
  ), env());
  assert.equal(tooMany.status, 400);
  assert.equal(upstreamCalled, false);

  const limited = await worker.fetch(
    chatRequest([{ role: "user", content: "Hello" }]),
    env({ CHAT_LIMITER: { limit: async () => ({ success: false }) } }),
  );
  assert.equal(limited.status, 429);
  assert.equal(upstreamCalled, false);
});

test("returns the reply contract and keeps the key out of the URL", async (t) => {
  const originalFetch = globalThis.fetch;
  let upstreamRequest;
  globalThis.fetch = async (url, options) => {
    upstreamRequest = { url: String(url), options };
    return Response.json({
      candidates: [{ content: { parts: [{ text: "A real Gemini answer." }] } }],
    });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const response = await worker.fetch(chatRequest([
    { role: "user", content: "Hello" },
    { role: "assistant", content: "Hi" },
    { role: "user", content: "Explain that again" },
  ]), env());
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    reply: "A real Gemini answer.",
  });
  assert.equal(upstreamRequest.options.headers["x-goog-api-key"], "test-secret");
  assert.equal(upstreamRequest.url.includes("test-secret"), false);
  const payload = JSON.parse(upstreamRequest.options.body);
  assert.deepEqual(payload.contents.map(({ role }) => role), ["user", "model", "user"]);
});

test("does not claim a model connection when the provider fails or has no key", async (t) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("upstream error", { status: 500 });
  t.after(() => { globalThis.fetch = originalFetch; });

  const failed = await worker.fetch(
    chatRequest([{ role: "user", content: "Hello" }]),
    env(),
  );
  assert.equal(failed.status, 502);
  assert.equal((await failed.json()).error.includes("upstream error"), false);

  const missingKey = await worker.fetch(
    chatRequest([{ role: "user", content: "Hello" }]),
    env({ GEMINI_API_KEY: "" }),
  );
  assert.equal(missingKey.status, 503);
});
