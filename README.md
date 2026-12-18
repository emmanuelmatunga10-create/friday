# FRIDAY

**Intelligence. Security. Absolute Control.**

FRIDAY is a responsive, browser-only personal assistant prototype for defensive security, learning, investigation, and guidance. It preserves the existing black-and-gold interface while clearly separating local demo behavior from future backend integrations.

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static file server, for example:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

No build step, package installation, backend, or API key is required.

## What works in this demo

- Navigate between the security center, assistant, detections, monitor, investigator, network view, vulnerability checklist, incident response, learning modules, reports, and settings.
- Review, search, filter, and locally update the status of sample alerts.
- Inspect pasted message text and URL strings, or analyze supported text log files (`.log`, `.txt`, `.csv`, `.json`, up to 2 MB). Processing happens in the browser; URLs are not opened or fetched, and files are not uploaded.
- Use browser speech recognition and speech synthesis where supported and permitted.
- Export a text report and an incident-response plan.
- Save optional preferences and conversation history in browser storage.
- Display Lusaka-time awareness and dynamic greeting periods.
- Use an isolated `AI_SERVICE` adapter that currently runs local demo logic and is ready for a future secure backend endpoint.

## Important limitations

This is a **demo, not a production security product**. All dashboard events, assets, metrics, and network relationships are illustrative. The assistant uses built-in local responses; no AI model, SIEM, threat-intelligence feed, endpoint agent, authentication provider, or live monitoring integration is connected. The URL and log checks are limited heuristics, not malware scanning, reputation lookups, vulnerability scanning, or confirmed detections.

Conversation memory is browser-local storage only. It is not cloud memory and does not synchronize across devices.

Production use would require a secure backend, authentication and role-based authorization, server-side secret management, validated data-source integrations, audit logging, encrypted transport and storage, and a reviewed incident-response workflow. Never paste passwords, access tokens, or sensitive personal information into the demo. Only assess systems you own or are explicitly authorized to manage.

## Project files

- `index.html` — application structure and views
- `styles.css` — responsive black-and-gold interface and animations
- `app.js` — browser-local interactions and analysis logic
