# FRIDAY

**A personal AI assistant with defensive security tools.**

FRIDAY is a static GitHub Pages site with optional real Google Gemini responses through a separate Cloudflare Worker. The Gemini API key belongs only in the Worker secret store. If no Worker URL is configured, FRIDAY stays in clearly labeled local demo mode.

## Run the website

Open `index.html` in a browser or serve the project with a static server:

```sh
python3 -m http.server 8000
```

No frontend build step or package installation is needed.

## Connect Google Gemini

You need a Google AI Studio API key and a Cloudflare account with Workers enabled. Provider and hosting free quotas, availability, and terms can change; check both providers before relying on free usage.

1. Create a Gemini API key in Google AI Studio.
2. Install or run Wrangler and authenticate to your Cloudflare account:

   ```sh
   npx wrangler login
   ```

3. From this repository, deploy the Worker, then store the key as a Worker secret:

   ```sh
   npx wrangler deploy
   npx wrangler secret put GEMINI_API_KEY
   ```

   `wrangler.toml` sets the allowed GitHub Pages origin, Gemini model, and a per-IP limit of 10 requests per minute. Never put the key in `config.js`, `app.js`, a GitHub Actions variable exposed to the page, or a committed file.

4. Open FRIDAY → Settings, paste the public Worker origin (for example, `https://friday-ai-backend.<your-subdomain>.workers.dev`) under **Connect your Gemini backend**, and choose **Check & save**. The address is public configuration; it contains no secret. `config.js` can also be used to set a default URL for everyone visiting the site.
5. Send a prompt and confirm the assistant status changes to **GOOGLE GEMINI · CONNECTED** after a successful provider response. A backend health check alone does not count as a verified model connection.

For local development, set `ALLOWED_ORIGIN` in `wrangler.toml` to the exact local site origin (such as `http://localhost:8000`) while testing, then restore the GitHub Pages origin before deploying.

## Backend protections

`worker.mjs` accepts only the configured website origin, validates roles and message sizes, applies a Cloudflare rate-limit binding, and keeps provider credentials on the server. It does not store conversations. Requests are sent to Google Gemini when the Worker is configured; avoid sending sensitive personal, account, or secret data. The browser's optional conversation memory is local storage only, not cloud memory. The public website has no user authentication, so do not treat the proxy as a private service.

## Demo features and limitations

Dashboard alerts, metrics, assets, monitor events, network topology, vulnerability recommendations, and report data are illustrative. They do not represent scans or findings from actual systems. The local assistant responses are demo logic, not an AI model; the interface labels this mode explicitly.

Investigator text, URL, and log review run locally using simple heuristics. They are not malware scanning, reputation lookups, vulnerability scanning, or confirmed detections. No security provider integration is included.

## Files

- `index.html` — application structure and views
- `styles.css` — responsive black-and-gold interface and animations
- `app.js` — browser interactions, settings, and AI client adapter
- `config.js` — public backend URL configuration; no secrets
- `worker.mjs` — secure Gemini API proxy
- `wrangler.toml` — Cloudflare Worker configuration
- `test/worker.test.mjs` — backend validation and provider-response tests
