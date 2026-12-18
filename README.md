# FRIDAY

FRIDAY is a static GitHub Pages assistant interface with a separate Cloudflare Worker chat backend.

## Run locally

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Chat sends `POST` requests to the configured endpoint with `{ "messages": [{ "role": "user", "content": "..." }] }` and expects a JSON `{ "reply": "..." }` response.

## Chat backend

The configured endpoint is `https://fridayai.emmanuelmatunga10.workers.dev/api/chat`. No provider API keys are stored in the website. `worker.mjs` accepts CORS requests only from `https://emmanuelmatunga10-create.github.io`; provider credentials belong in Cloudflare Worker secrets.

The chat forwards recent conversation history (up to 20 messages) for follow-up context. Optional saved conversation memory remains in the visitor's browser and is not cloud memory. Chat content is sent to the configured backend.

The Worker source and its configuration are included in this repository. When deploying that Worker, use the secrets configured for the chosen AI provider and confirm the deployed `/api/chat` route returns a non-empty `reply` field. A successful Pages deployment does not deploy the Worker.

## Demo features and limitations

Dashboard alerts, metrics, assets, monitor events, network topology, vulnerability recommendations, and report data are illustrative and do not represent scans or findings from actual systems. Investigator text, URL, and log review use local heuristics; they are not malware scanning, reputation lookups, vulnerability scanning, or confirmed detections. No security provider integration is included.

Never paste passwords, access tokens, or sensitive personal information into FRIDAY. Only assess systems you own or are explicitly authorized to manage.

## Files

- `index.html` — application structure and views
- `styles.css` — responsive black-and-gold interface
- `app.js` — chat client, settings, and browser interactions
- `config.js` — public chat endpoint; contains no secrets
- `worker.mjs` — Cloudflare Worker proxy with request validation and origin restrictions
- `wrangler.toml` — Worker configuration
- `test/worker.test.mjs` — backend request, CORS, and response-contract tests
