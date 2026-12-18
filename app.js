(() => {
  "use strict";

  const STORE = {
    alertState: "friday.alert-state",
    memory: "friday.memory",
    messages: "friday.messages",
    settings: "friday.settings",
  };

  const configuredApiUrl = window.FRIDAY_CONFIG?.apiUrl?.trim() || "";
  const AI_SERVICE = {
    endpoint: configuredApiUrl.replace(/\/+$/, ""),
    setEndpoint(endpoint) {
      this.endpoint = endpoint.replace(/\/+$/, "");
    },
    async checkHealth() {
      if (!this.endpoint) return { configured: false };
      const response = await fetch(`${this.endpoint}/health`, {
        method: "GET",
        credentials: "omit",
      });
      if (!response.ok) throw new Error(`AI backend returned ${response.status}`);
      const data = await response.json();
      return { configured: true, modelConfigured: data.modelConfigured === true };
    },
    async send(messages) {
      if (!this.endpoint) {
        await new Promise((resolve) => window.setTimeout(resolve, 420));
        const prompt = messages[messages.length - 1]?.content || "";
        return { text: localAssistantAnswer(prompt), source: "local-demo" };
      }
      const response = await fetch(`${this.endpoint}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        body: JSON.stringify({ messages }),
      });
      if (!response.ok) throw new Error(`AI service returned ${response.status}`);
      const data = await response.json();
      if (!data?.text) throw new Error("The AI service returned an invalid response.");
      if (data.source !== "google-gemini") throw new Error("The backend did not confirm a Gemini response.");
      return { text: String(data.text), source: data.source };
    },
  };

  const alerts = [
    { id: "evt-1042", title: "Repeated sign-in failures", category: "Identity", severity: "high", asset: "analyst@example.test", detected: "09:42:18", when: "12 min ago", status: "new", explanation: "Multiple failed sign-in attempts followed by a successful login from a new location in this sample event.", action: "Verify the sign-in with the account owner. If unexpected, reset credentials from a trusted device, revoke active sessions, and enable MFA." },
    { id: "evt-1038", title: "Suspicious email reported", category: "Phishing", severity: "high", asset: "Inbox · sample", detected: "09:18:04", when: "36 min ago", status: "investigating", explanation: "A sample email uses urgent language and an account verification link. No message or link was fetched.", action: "Do not follow the link or enter credentials. Report it through your mail provider, then verify the request through a known, separate channel." },
    { id: "evt-1033", title: "Outdated software reminder", category: "Vulnerability", severity: "medium", asset: "Workstation · sample", detected: "08:57:39", when: "57 min ago", status: "new", explanation: "A generic sample reminder suggests checking whether an application is supported and patched.", action: "Verify the installed version with your software inventory and apply vendor updates after reviewing compatibility and backups." },
    { id: "evt-1027", title: "Unusual outbound connection", category: "Network", severity: "medium", asset: "NAS · sample", detected: "08:24:11", when: "1 hr ago", status: "new", explanation: "The illustrative event describes a device contacting an unfamiliar destination outside its usual pattern.", action: "Compare with expected service activity and device logs. If unexplained, restrict connectivity through your authorized router controls and preserve relevant logs." },
  ];

  const activity = [
    ["09:42", "Sign-in anomaly detected", "Identity · analyst@example.test"],
    ["09:18", "Phishing report submitted", "Mail · sample workspace"],
    ["08:57", "Patch recommendation added", "Workstation · sample"],
    ["08:24", "Network event flagged", "NAS · sample environment"],
  ];

  const streamEvents = [
    ["09:42:18", "Authentication", "Repeated sign-in failures for analyst@example.test", "warn"],
    ["09:38:52", "System", "Sample workstation heartbeat received", ""],
    ["09:31:06", "Network", "Illustrative outbound connection flagged for review", "danger"],
    ["09:18:04", "Email", "Suspicious message reported by sample user", "warn"],
    ["09:04:23", "Identity", "MFA challenge completed for sample account", ""],
    ["08:57:39", "Vulnerability", "Generic patch reminder added to sample checklist", "warn"],
    ["08:41:12", "System", "Demo event stream initialized", ""],
  ];

  const recommendations = [
    ["⬡", "Review operating system updates", "Check vendor-supported versions and install security updates after verifying backups.", "Patching"],
    ["◉", "Enable multi-factor authentication", "Prioritize email, financial, and administrator accounts. Store recovery codes securely.", "Identity"],
    ["▤", "Verify backup recovery", "Confirm backups are isolated, recent, and can be restored. Keep at least one protected copy.", "Resilience"],
  ];

  const playbookSteps = [
    ["Preserve evidence", "Record what happened, when, affected accounts/devices, and relevant alerts. Avoid deleting suspicious messages or logs."],
    ["Verify and scope", "Use a trusted channel to confirm activity. Identify related accounts or devices you own or are authorized to manage."],
    ["Contain carefully", "Follow your organization's process. Revoke sessions or isolate a device only when authorized and aware of operational impact."],
    ["Recover and learn", "Apply vendor guidance, restore from known-good backups if needed, and document follow-up actions."],
  ];

  const courses = [
    { icon: "◇", title: "Security fundamentals", level: "FOUNDATION", duration: "12 MIN", description: "Understand confidentiality, integrity, availability, and the habits that reduce everyday risk.", lesson: "The CIA triad describes three security goals: confidentiality (only authorized people can see data), integrity (data stays accurate), and availability (systems are usable when needed). Start with unique passwords, MFA, updates, and reliable backups." },
    { icon: "⌁", title: "Network security basics", level: "FOUNDATION", duration: "18 MIN", description: "Learn network boundaries, Wi-Fi encryption, segmentation, and safe home router practices.", lesson: "A network boundary controls which devices and services can communicate. Use WPA2-AES or WPA3 Wi-Fi, change default administrator credentials, update router firmware, turn off remote administration if unused, and keep guest or IoT devices on a separate network where practical." },
    { icon: "▣", title: "Linux hardening", level: "PRACTICAL", duration: "20 MIN", description: "Build a defensive checklist for updates, least privilege, SSH, and audit records.", lesson: "Begin with supported packages and timely security updates. Use separate non-administrator accounts for daily work, apply least privilege, restrict SSH to trusted users and key-based authentication where appropriate, review system logs, and keep recovery backups. Test changes before applying them to production." },
    { icon: "⌕", title: "Phishing investigation", level: "PRACTICAL", duration: "15 MIN", description: "Practice identifying sender anomalies, urgency, link mismatches, and safe reporting.", lesson: "Inspect the sender address rather than only the display name. Look for unexpected urgency, requests for credentials or payment, and links whose visible text differs from their destination. Do not open suspicious links; report the message using your organization's process and confirm requests via a known channel." },
    { icon: "▤", title: "Digital forensics essentials", level: "INTERMEDIATE", duration: "22 MIN", description: "Learn evidence preservation, timelines, hashes, and why chain of custody matters.", lesson: "Preserve original evidence and document who collected it, when, and how. Work from copies when possible, keep a timeline with time zones, and record file hashes to help detect accidental changes. Follow your organization’s legal and incident-response procedures." },
    { icon: "⬡", title: "Web security concepts", level: "INTERMEDIATE", duration: "20 MIN", description: "Explore safe input handling, authentication, and defensive testing in authorized labs.", lesson: "Secure web applications validate data on the server, encode output for its context, use well-designed authentication and authorization, and keep dependencies current. Test only applications you own or have explicit permission to assess, preferably in an isolated training lab." },
    { icon: "◎", title: "Cryptography fundamentals", level: "FOUNDATION", duration: "16 MIN", description: "Learn encryption, hashing, digital signatures, and practical key management.", lesson: "Encryption protects confidentiality using keys; hashes help identify changes; digital signatures support authenticity and integrity. Use established, maintained libraries and protocols rather than inventing cryptography. Protect and rotate keys according to your organization's requirements." },
    { icon: "⌘", title: "Threat intelligence literacy", level: "PRACTICAL", duration: "14 MIN", description: "Evaluate indicators, context, confidence, and safe use of intelligence feeds.", lesson: "An indicator is a clue, not proof. Consider source reliability, age, confidence, and whether it applies to your environment. Correlate intelligence with authorized logs and context, avoid visiting suspicious URLs, and document uncertainty before taking action." },
    { icon: "↗", title: "Incident response tabletop", level: "PRACTICAL", duration: "25 MIN", description: "Walk through roles, communication, containment decisions, and recovery planning.", lesson: "A tabletop exercise lets a team rehearse decisions without changing production systems. Agree on roles, escalation contacts, evidence preservation, decision authority, communication channels, and recovery priorities. Record lessons learned and update the playbook." },
  ];

  const pageNames = {
    home: "Overview", assistant: "AI Assistant", threats: "Threat Detection",
    monitor: "Security Monitor", investigator: "AI Investigator", network: "Network Security",
    vulnerabilities: "Vulnerability Scanner", response: "Incident Response", lab: "Cyber Lab",
    reports: "Security Reports", settings: "Settings",
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  let uploadedText = "";
  let recognition = null;
  let speaking = false;
  let monitoring = false;
  let savedMessages = [];
  let conversationHistory = [];
  let chatPending = false;
  let chatGeneration = 0;
  let geminiVerified = false;
  let sampleStreamTimer = null;

  function readStored(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStored(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      showToast("Could not save this preference in browser storage.");
      return false;
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]);
  }

  function resetChatBusyState() {
    chatGeneration += 1;
    chatPending = false;
    $("#chatForm .send-button").disabled = false;
    $("#chatForm .send-button").removeAttribute("aria-busy");
    $("#chatStatus").textContent = "";
    $("#chatConnectionStatus").textContent = geminiVerified
      ? "GOOGLE GEMINI · CONNECTED"
      : AI_SERVICE.endpoint
        ? "GEMINI BACKEND · MODEL NOT VERIFIED"
        : "LOCAL DEMO · NO AI PROVIDER";
  }

  function setGeminiIntegrationStatus(status) {
    const element = $("#aiIntegrationStatus");
    if (element) element.textContent = status;
  }

  function backendEndpoint(value) {
    const raw = value.trim();
    if (!raw) return "";
    let url;
    try {
      url = new URL(raw);
    } catch {
      throw new Error("Enter a valid HTTPS backend URL.");
    }
    const localHost = ["localhost", "127.0.0.1"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(localHost && url.protocol === "http:")) ||
        url.username || url.password || url.search || url.hash || url.pathname !== "/") {
      throw new Error("Use a backend origin such as https://your-worker.workers.dev.");
    }
    return url.origin;
  }

  async function checkAIBackend() {
    if (!AI_SERVICE.endpoint) {
      geminiVerified = false;
      $("#chatConnectionStatus").textContent = "LOCAL DEMO · NO AI PROVIDER";
      setGeminiIntegrationStatus("NOT CONFIGURED");
      return;
    }
    geminiVerified = false;
    $("#chatConnectionStatus").textContent = "CHECKING GEMINI BACKEND…";
    setGeminiIntegrationStatus("CHECKING BACKEND");
    try {
      const health = await AI_SERVICE.checkHealth();
      $("#chatConnectionStatus").textContent = health.modelConfigured
        ? "BACKEND READY · MODEL NOT VERIFIED"
        : "BACKEND READY · KEY MISSING";
      setGeminiIntegrationStatus(health.modelConfigured
        ? "MODEL NOT VERIFIED"
        : "API KEY MISSING");
    } catch {
      $("#chatConnectionStatus").textContent = "GEMINI BACKEND · UNAVAILABLE";
      setGeminiIntegrationStatus("BACKEND UNAVAILABLE");
    }
  }

  function updateLusakaGreeting() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Lusaka",
      hour: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
    const hour = Number(parts.find((part) => part.type === "hour")?.value || 0);
    let greeting = "Good night";
    if (hour >= 5 && hour <= 11) greeting = "Good morning";
    else if (hour >= 12 && hour <= 16) greeting = "Good afternoon";
    else if (hour >= 17 && hour <= 20) greeting = "Good evening";
    $("#greetingHeading").innerHTML = `${greeting}, <em>Analyst.</em>`;
  }

  function showToast(message) {
    const region = $("#toastRegion");
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    region.append(toast);
    window.setTimeout(() => toast.remove(), 3600);
  }

  function navigate(page) {
    if (!pageNames[page]) return;
    $$(".page").forEach((section) => section.classList.toggle("active", section.id === `page-${page}`));
    $$(".nav-item[data-page]").forEach((item) => item.classList.toggle("active", item.dataset.page === page));
    $("#pageCrumb").textContent = pageNames[page];
    $("#sidebar").classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (page === "assistant") $("#chatInput").focus({ preventScroll: true });
  }

  function stateFor(alert) {
    const state = readStored(STORE.alertState, {});
    const saved = state[alert.id];
    return ["new", "investigating", "resolved"].includes(saved) ? saved : alert.status;
  }

  function setAlertState(id, status) {
    const state = readStored(STORE.alertState, {});
    state[id] = status;
    writeStored(STORE.alertState, state);
    renderAlerts();
  }

  function severityClass(severity) {
    return ["high", "medium", "low"].includes(severity) ? severity : "low";
  }

  function alertRow(alert, compact = false) {
    const status = stateFor(alert);
    if (compact) {
      return `<div class="alert-row" role="button" tabindex="0" data-alert-id="${alert.id}"><i class="alert-signal ${severityClass(alert.severity)}"></i><span><span class="alert-title">${escapeHtml(alert.title)}</span><span class="alert-meta">${escapeHtml(alert.category)} · ${escapeHtml(alert.when)}</span></span><span class="severity-badge ${severityClass(alert.severity)}">${escapeHtml(alert.severity)}</span></div>`;
    }
    return `<tr><td><span class="event-name">${escapeHtml(alert.title)}</span><span class="event-sub">${escapeHtml(alert.explanation)}</span></td><td>${escapeHtml(alert.category)}</td><td><span class="severity-badge ${severityClass(alert.severity)}">${escapeHtml(alert.severity)}</span></td><td>${escapeHtml(alert.asset)}</td><td>${escapeHtml(alert.detected)}</td><td><span class="status-badge ${status}">${escapeHtml(status)}</span></td><td><button class="table-action" data-alert-id="${alert.id}">Review</button></td></tr>`;
  }

  function renderAlerts() {
    $("#homeAlerts").innerHTML = alerts.slice(0, 4).map((alert) => alertRow(alert, true)).join("");
    const query = ($("#alertSearch")?.value || "").trim().toLowerCase();
    const severity = $("#severityFilter")?.value || "all";
    const status = $("#statusFilter")?.value || "all";
    const filtered = alerts.filter((alert) => {
      const queryMatch = !query || [alert.title, alert.category, alert.asset, alert.explanation].some((value) => value.toLowerCase().includes(query));
      return queryMatch && (severity === "all" || alert.severity === severity) && (status === "all" || stateFor(alert) === status);
    });
    $("#alertTable").innerHTML = filtered.map((alert) => alertRow(alert)).join("");
    $("#alertResults").textContent = `${filtered.length} event${filtered.length === 1 ? "" : "s"}`;
    const open = alerts.filter((alert) => stateFor(alert) !== "resolved").length;
    $("#openAlertsMetric").textContent = String(open).padStart(2, "0");
    $("#alertCount").textContent = String(open).padStart(2, "0");
    if ($("#reportAlertCount")) $("#reportAlertCount").textContent = String(open);
    const navCount = $('.nav-item[data-page="threats"] .nav-count');
    if (navCount) navCount.textContent = String(open);
  }

  function renderActivity() {
    $("#activityTimeline").innerHTML = activity.map(([time, title, detail]) =>
      `<div class="timeline-item"><i class="timeline-mark"></i><strong>${escapeHtml(title)}</strong><small>${escapeHtml(detail)} · ${escapeHtml(time)}</small></div>`).join("");
    $("#monitorStream").innerHTML = streamEvents.map(([time, category, detail, kind]) =>
      `<div class="stream-event"><span class="stream-time">${time}</span><i class="stream-indicator ${kind}"></i><span class="stream-description">${escapeHtml(detail)}<small>${escapeHtml(category)} · illustrative sample</small></span><span class="status-badge ${kind === "danger" ? "new" : kind === "warn" ? "investigating" : "resolved"}">${kind === "danger" ? "REVIEW" : kind === "warn" ? "SAMPLE" : "INFO"}</span></div>`).join("");
  }

  function renderRecommendations() {
    $("#recommendationList").innerHTML = recommendations.map(([icon, title, description, category], index) =>
      `<div class="recommendation"><span class="recommendation-icon">${icon}</span><span><strong>${escapeHtml(title)}</strong><small>${escapeHtml(description)}</small></span><button class="verify-button" data-recommendation="${index}">Mark reviewed</button></div>`).join("");
  }

  function renderPlaybook() {
    $("#playbook").innerHTML = playbookSteps.map(([title, description], index) =>
      `<div class="playbook-step"><span class="step-num">${index + 1}</span><span><strong>${escapeHtml(title)}</strong><p>${escapeHtml(description)}</p></span></div>`).join("");
  }

  function renderCourses() {
    $("#courseGrid").innerHTML = courses.map((course, index) =>
      `<article class="course-card"><span class="course-icon">${course.icon}</span><h3>${escapeHtml(course.title)}</h3><p>${escapeHtml(course.description)}</p><div class="course-meta"><span>${course.level}</span><span>${course.duration}</span></div><button data-course="${index}">Open lesson <span>→</span></button></article>`).join("");
  }

  function modal({ kicker = "FRIDAY", title, content = "", actions = [] }) {
    $("#modalKicker").textContent = kicker;
    $("#modalTitle").textContent = title;
    $("#modalContent").innerHTML = content;
    const actionRoot = $("#modalActions");
    actionRoot.replaceChildren();
    actions.forEach(({ label, className = "button button-outline", onClick }) => {
      const button = document.createElement("button");
      button.className = className;
      button.textContent = label;
      button.addEventListener("click", onClick);
      actionRoot.append(button);
    });
    $("#modalBackdrop").hidden = false;
    $("#modalClose").focus();
  }

  function closeModal() {
    $("#modalBackdrop").hidden = true;
  }

  function alertDetails(id) {
    const alert = alerts.find((item) => item.id === id);
    if (!alert) return;
    const status = stateFor(alert);
    const content = `<div class="modal-detail"><strong>SEVERITY / STATUS</strong><span>${escapeHtml(alert.severity.toUpperCase())} · ${escapeHtml(status.toUpperCase())}</span></div><div class="modal-detail"><strong>CATEGORY / ASSET</strong><span>${escapeHtml(alert.category)} · ${escapeHtml(alert.asset)}</span></div><div class="modal-detail"><strong>DETECTED</strong><span>${escapeHtml(alert.detected)} · sample event</span></div><div class="modal-detail"><strong>WHAT THIS MEANS</strong><span>${escapeHtml(alert.explanation)}</span></div><div class="modal-detail"><strong>RECOMMENDED DEFENSIVE ACTION</strong><span>${escapeHtml(alert.action)}</span></div><p class="tiny-note">Illustrative event only. No underlying device or account was inspected.</p>`;
    const actions = [];
    if (status !== "investigating") actions.push({ label: "Mark investigating", className: "button button-outline", onClick: () => { setAlertState(id, "investigating"); closeModal(); showToast("Alert status updated in this browser."); } });
    if (status !== "resolved") actions.push({ label: "Mark resolved", className: "button button-gold", onClick: () => { setAlertState(id, "resolved"); closeModal(); showToast("Alert marked resolved locally."); } });
    modal({ kicker: "SAMPLE ALERT · TRIAGE", title: alert.title, content, actions });
  }

  function renderChatMessage(role, text, persist = true) {
    const messages = $("#chatMessages");
    const message = document.createElement("div");
    message.className = `chat-message ${role}`;
    const avatar = document.createElement("span");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "A" : "F";
    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.textContent = text;
    const time = document.createElement("small");
    time.className = "message-time";
    time.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    bubble.append(time);
    message.append(avatar, bubble);
    messages.append(message);
    messages.scrollTop = messages.scrollHeight;
    if (persist && $("#memorySetting").checked) {
      savedMessages.push({ role, text });
      writeStored(STORE.messages, savedMessages.slice(-30));
    }
  }

  function localAssistantAnswer(prompt) {
    const q = prompt.toLowerCase();
    if (/alert|threat|security centre|security center|what is happening|briefing/.test(q)) {
      const active = alerts.filter((item) => stateFor(item) !== "resolved");
      return `Here’s the sample security briefing: ${active.length} illustrative alerts remain open, including ${active.filter((item) => item.severity === "high").length} high-severity items. The most urgent sample item is “${active[0]?.title || "No open alerts"}.” These are demo events only; no live security feeds are connected.`;
    }
    if (/report|summary/.test(q)) return "I can prepare a local text report of the current demo workspace, including sample alerts and defensive recommendations. Open Security Reports and choose “Download report.” It will be labeled as demo data.";
    if (/scan|assessment|monitor/.test(q)) return "I can run a demo assessment that adds one clearly labeled sample event, or show the sample monitor stream. I cannot scan devices or networks from this browser. Use Threat Detection → Run demo assessment to try the local workflow.";
    if (/vulnerab|patch|cve/.test(q)) return "No vulnerability scanner or CVE feed is connected. For systems you own, review vendor security advisories, inventory installed versions, and apply supported updates after checking backups and compatibility. The Vulnerability Scanner section contains generic checks, not detected findings.";
    if (/email|phish|message|suspicious/.test(q)) return "I can help review a message locally. Open AI Investigator → Message, paste the text without passwords or sensitive data, and select Analyze. I’ll look for common warning signs; I won’t open links or contact external services.";
    if (/password|account|mfa|multi.factor/.test(q)) return "Use a unique, long password for every account, stored in a reputable password manager. Enable MFA—prefer passkeys or an authenticator app where supported—and review recovery methods and active sessions. Never share a one-time code with someone who contacted you.";
    if (/learn|teach|course|lab|ethical/.test(q)) return "Cyber Lab has short, defensive learning modules for fundamentals, networking, Linux hardening, phishing investigation, forensics, and more. Practice only in systems you own or have explicit authorization to use.";
    if (/url|link/.test(q)) return "You can inspect a URL string in AI Investigator → URL. FRIDAY will parse it locally but will not visit it, resolve it, or send it to a reputation service. Treat any heuristic result as a clue, not proof.";
    return "I’m the local FRIDAY demo assistant, not a connected AI model. I can explain the sample alerts, give defensive security guidance, help inspect text or URLs locally, and guide you through the learning modules. No external systems or AI provider are connected.";
  }

  async function submitPrompt(value) {
    const prompt = value.trim();
    const input = $("#chatInput");
    const sendButton = $("#chatForm .send-button");
    if (!prompt) {
      input.setAttribute("aria-invalid", "true");
      $("#chatStatus").textContent = "Enter a message before sending.";
      input.focus();
      return;
    }
    if (chatPending) {
      showToast("FRIDAY is already preparing a response.");
      return;
    }
    const generation = chatGeneration;
    input.removeAttribute("aria-invalid");
    chatPending = true;
    sendButton.disabled = true;
    sendButton.setAttribute("aria-busy", "true");
    $("#chatStatus").textContent = "Preparing a response…";
    $("#chatConnectionStatus").textContent = AI_SERVICE.endpoint
      ? "GEMINI · WAITING FOR RESPONSE"
      : "LOCAL DEMO · PROCESSING";
    renderChatMessage("user", prompt);
    conversationHistory.push({ role: "user", content: prompt });
    input.value = "";

    try {
      const response = await AI_SERVICE.send(conversationHistory);
      if (generation !== chatGeneration) return;
      renderChatMessage("assistant", response.text);
      conversationHistory.push({ role: "assistant", content: response.text });
      $("#chatStatus").textContent =
        response.source === "local-demo"
          ? "Response generated locally by FRIDAY demo logic."
          : "Response received from Google Gemini.";
      $("#chatConnectionStatus").textContent =
        response.source === "local-demo"
          ? "LOCAL DEMO · NO AI PROVIDER"
          : "GOOGLE GEMINI · CONNECTED";
      if (response.source === "google-gemini") {
        geminiVerified = true;
        setGeminiIntegrationStatus("CONNECTED · VERIFIED");
      }
      $("#voiceState").textContent = speaking ? "SPEAKING" : "VOICE STANDBY";
      if ($("#voiceSetting").checked) speak(response.text);
      else $("#voiceVisual").classList.remove("active");
    } catch (error) {
      if (generation !== chatGeneration) return;
      const message = "FRIDAY could not get a response from the AI service. Please try again. No response was generated.";
      renderChatMessage("assistant", message);
      $("#chatStatus").textContent = "Error: AI service unavailable.";
      $("#chatConnectionStatus").textContent = AI_SERVICE.endpoint
        ? "GEMINI · UNAVAILABLE"
        : "LOCAL DEMO · UNAVAILABLE";
      if (AI_SERVICE.endpoint) {
        geminiVerified = false;
        setGeminiIntegrationStatus("UNAVAILABLE");
      }
      $("#voiceState").textContent = "VOICE STANDBY";
      $("#voiceVisual").classList.remove("active");
      showToast("AI service error. No response was generated.");
      console.error("FRIDAY chat error:", error);
    } finally {
      if (generation === chatGeneration) {
        chatPending = false;
        sendButton.disabled = false;
        sendButton.removeAttribute("aria-busy");
        window.setTimeout(() => {
          if (!chatPending) $("#chatStatus").textContent = "";
        }, 3200);
      }
    }
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      $("#voiceVisual").classList.remove("active");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const selected = $("#voiceSelect").value;
    const voice = window.speechSynthesis.getVoices().find((item) => item.name === selected);
    if (voice) utterance.voice = voice;
    speaking = true;
    $("#voiceState").textContent = "SPEAKING";
    $("#voiceVisual").classList.add("active");
    utterance.onend = () => {
      speaking = false;
      if (!recognition) $("#voiceState").textContent = "VOICE STANDBY";
      if (!recognition) $("#voiceVisual").classList.remove("active");
    };
    utterance.onerror = () => {
      speaking = false;
      $("#voiceState").textContent = "VOICE STANDBY";
      $("#voiceVisual").classList.remove("active");
    };
    window.speechSynthesis.speak(utterance);
  }

  function toggleRecognition() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      showToast("Voice recognition is not supported in this browser. You can still type to FRIDAY.");
      return;
    }
    if (recognition) {
      recognition.stop();
      recognition = null;
      $("#voiceState").textContent = "VOICE STANDBY";
      $("#voiceVisual").classList.remove("active");
      $("#voiceToggle").innerHTML = "<span>♩</span> Start listening";
      $("#voiceButton").classList.remove("recording");
      return;
    }
    window.speechSynthesis?.cancel();
    const instance = new Recognition();
    instance.lang = navigator.language || "en-US";
    instance.interimResults = false;
    instance.maxAlternatives = 1;
    instance.onstart = () => {
      recognition = instance;
      $("#voiceState").textContent = "LISTENING";
      $("#voiceVisual").classList.add("active");
      $("#voiceToggle").innerHTML = "<span>■</span> Stop listening";
      $("#voiceButton").classList.add("recording");
    };
    instance.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      $("#chatInput").value = transcript.replace(/^\s*friday[,:]?\s*/i, "");
      if ($("#chatInput").value.trim()) $("#chatForm").requestSubmit();
    };
    instance.onerror = (event) => {
      if (event.error !== "no-speech" && event.error !== "aborted") showToast(`Voice input error: ${event.error}.`);
    };
    instance.onend = () => {
      recognition = null;
      $("#voiceState").textContent = speaking ? "SPEAKING" : "VOICE STANDBY";
      $("#voiceVisual").classList.toggle("active", speaking);
      $("#voiceToggle").innerHTML = "<span>♩</span> Start listening";
      $("#voiceButton").classList.remove("recording");
    };
    try {
      instance.start();
    } catch {
      recognition = null;
      showToast("Could not start voice recognition. Check microphone permissions and try again.");
    }
  }

  function addFinding(title, risk, summary, evidence, actions) {
    const root = $("#analysisResult");
    root.className = "analysis-content";
    root.replaceChildren();
    const header = document.createElement("div");
    header.className = "finding-summary";
    const riskLine = document.createElement("div");
    riskLine.className = "finding-risk";
    riskLine.textContent = `◇ ${risk} · HEURISTIC ASSESSMENT`;
    const heading = document.createElement("h3");
    heading.textContent = title;
    const explanation = document.createElement("p");
    explanation.textContent = summary;
    header.append(riskLine, heading, explanation);
    root.append(header);
    const sections = [["EVIDENCE", evidence], ["RECOMMENDED DEFENSIVE ACTION", actions]];
    sections.forEach(([label, items]) => {
      const section = document.createElement("div");
      section.className = "finding-section";
      const h4 = document.createElement("h4");
      h4.textContent = label;
      const ul = document.createElement("ul");
      items.forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        ul.append(li);
      });
      section.append(h4, ul);
      root.append(section);
    });
  }

  function analyzeMessage(text) {
    const lower = text.toLowerCase();
    const cues = [];
    const patterns = [
      [/urgent|immediately|within \d+ (?:minutes?|hours?)|act now/, "Urgency or pressure to act quickly"],
      [/password|verify your account|sign[\s-]?in|login|credentials/, "Request or mention of account credentials"],
      [/gift card|wire transfer|payment|invoice|bank details/, "Financial or payment-related request"],
      [/click here|open the link|visit the link|http[s]?:\/\//, "Link or instruction to visit a URL"],
      [/suspended|locked|terminated|unusual activity/, "Threat of account restriction or alarming activity"],
    ];
    patterns.forEach(([pattern, cue]) => { if (pattern.test(lower)) cues.push(cue); });
    if (!text.trim()) {
      showToast("Paste message text before running analysis.");
      return;
    }
    const risk = cues.length >= 3 ? "HIGH INDICATORS" : cues.length ? "REVIEW SUGGESTED" : "NO OBVIOUS CUES";
    addFinding(
      cues.length ? "Potential social-engineering indicators" : "No common warning phrases detected",
      risk,
      cues.length ? "This is a heuristic review, not a verdict. Legitimate messages can use similar language, and harmful messages may avoid these patterns." : "The quick local checks found none of the common phrases they look for. This does not establish that the message is safe.",
      cues.length ? cues : ["No configured warning phrases were present in the supplied text."],
      ["Do not follow unexpected links or provide credentials from a message.", "Verify requests through a known, independent contact method.", "Report suspected phishing through your organization's approved channel."],
    );
  }

  function analyzeUrl(value) {
    let url;
    try {
      url = new URL(value.trim());
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("Unsupported protocol");
    } catch {
      showToast("Enter a complete http:// or https:// URL. FRIDAY will not open it.");
      return;
    }
    const cues = [];
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:") cues.push("The URL does not use HTTPS.");
    if (host.startsWith("xn--") || host.includes(".xn--")) cues.push("The hostname contains an internationalized punycode label.");
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) cues.push("The hostname is an IPv4 address rather than a familiar domain name.");
    if (url.username || url.password) cues.push("The URL includes user-information fields before the hostname.");
    if (url.port && !["80", "443"].includes(url.port)) cues.push(`The URL specifies a non-default port (${url.port}).`);
    if (url.href.length > 120) cues.push("The URL is unusually long.");
    if (/(bit\.ly|tinyurl\.com|t\.co|goo\.gl)$/i.test(host)) cues.push("The hostname appears to be a link-shortening service.");
    const suspicious = cues.length > 0;
    addFinding(
      suspicious ? "URL has characteristics to review" : "No obvious URL-string concerns",
      suspicious ? "REVIEW SUGGESTED" : "LIMITED CHECK",
      "FRIDAY only examined the text you entered. It did not resolve, open, scan, or submit the URL to a third party. URL-string cues are not proof of maliciousness or safety.",
      cues.length ? cues : ["The limited string checks found no configured warning characteristics."],
      ["Do not open an unexpected link; visit the service through a bookmark or typed address.", "Verify the sender and request through a trusted, separate channel.", "Use an approved reputation service only if your policy permits sharing the URL."],
    );
  }

  function analyzeLog(text, filename) {
    const lines = text.split(/\r?\n/).filter(Boolean);
    const suspicious = lines.filter((line) => /failed|denied|unauthori[sz]ed|malware|phish|suspicious|critical|error|blocked/i.test(line));
    const auth = lines.filter((line) => /login|sign.?in|authentication|failed password/i.test(line));
    const examples = suspicious.slice(0, 5).map((line) => line.slice(0, 220));
    addFinding(
      "Local log review complete",
      suspicious.length > 10 ? "REVIEW SUGGESTED" : "LIMITED CHECK",
      `${filename}: reviewed ${lines.length} non-empty line${lines.length === 1 ? "" : "s"} locally. This simple keyword pass is not a SIEM, parser, or detection engine.`,
      [`${suspicious.length} line(s) matched generic review terms.`, `${auth.length} line(s) appeared to mention authentication.`, ...(examples.length ? examples.map((line) => `Sample match: ${line}`) : ["No configured review keywords were found."])],
      ["Preserve the original log and note its source and time zone.", "Correlate any concerning entries with authorized system records.", "Do not treat keyword matches as confirmed incidents; follow your response process."],
    );
  }

  function inspectSelectedFile(file) {
    $("#analyzeLog").disabled = true;
    $("#fileResult").textContent = "";
    uploadedText = "";
    if (!file) return;
    const validName = /\.(log|txt|csv|json)$/i.test(file.name);
    if (!validName || file.size > 2 * 1024 * 1024) {
      $("#fileResult").textContent = !validName ? "Unsupported file type. Choose .log, .txt, .csv, or .json." : "File exceeds the 2 MB limit.";
      $("#logFile").value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      uploadedText = typeof reader.result === "string" ? reader.result : "";
      $("#fileResult").textContent = `Ready: ${file.name} · ${(file.size / 1024).toFixed(1)} KB · processed in this browser`;
      $("#analyzeLog").disabled = false;
    };
    reader.onerror = () => {
      $("#fileResult").textContent = "Could not read this file. Try another supported text file.";
      showToast("The selected file could not be read.");
    };
    reader.readAsText(file);
  }

  function createReportText() {
    const open = alerts.filter((item) => stateFor(item) !== "resolved");
    return [
      "FRIDAY SECURITY BRIEFING",
      `Generated: ${new Date().toLocaleString()}`,
      "DATA CLASSIFICATION: ILLUSTRATIVE DEMO DATA — NOT A LIVE SECURITY ASSESSMENT",
      "",
      "OVERVIEW",
      "Sample security posture: 72/100 (illustrative)",
      `Open sample alerts: ${open.length}`,
      "Connected security data sources: 0",
      "Live monitoring: Not configured",
      "",
      "SAMPLE ALERTS",
      ...alerts.map((item) => `- [${item.severity.toUpperCase()} / ${stateFor(item).toUpperCase()}] ${item.title} — ${item.category}, ${item.asset}. ${item.explanation}`),
      "",
      "DEFENSIVE RECOMMENDATIONS",
      ...recommendations.map((item) => `- ${item[1]}: ${item[2]}`),
      "",
      "LIMITATIONS",
      "This local report includes illustrative sample events and generic guidance only. No endpoints, accounts, networks, or external services were inspected.",
    ].join("\n");
  }

  function downloadReport() {
    const blob = new Blob([createReportText()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `friday-security-report-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Demo security report downloaded.");
  }

  function runDemoAssessment() {
    const id = `demo-${Date.now()}`;
    alerts.unshift({
      id, title: "Demo assessment completed", category: "Assessment", severity: "low",
      asset: "Local demo workspace", detected: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      when: "just now", status: "new", explanation: "A local UI demonstration event was created. No system or account was assessed.",
      action: "Connect an authorized security data provider in a properly secured backend for real assessment results. This button only exercises the sample alert workflow.",
    });
    activity.unshift(["now", "Demo assessment completed", "Local UI simulation · no systems scanned"]);
    renderAlerts();
    renderActivity();
    showToast("Demo event added. No systems were scanned.");
  }

  function updateVoiceList() {
    if (!("speechSynthesis" in window)) return;
    const select = $("#voiceSelect");
    const settings = readStored(STORE.settings, {});
    const current = select.value || settings.voice || "";
    const voices = window.speechSynthesis.getVoices();
    select.replaceChildren(new Option("System default", ""));
    voices.forEach((voice) => select.add(new Option(`${voice.name}${voice.lang ? ` (${voice.lang})` : ""}`, voice.name)));
    if (voices.some((voice) => voice.name === current)) select.value = current;
  }

  function setChartLabels(range) {
    const end = new Date();
    let start = new Date(end);
    if (range === "Last 30 days") start.setDate(start.getDate() - 29);
    else if (range === "This quarter") start = new Date(end.getFullYear(), Math.floor(end.getMonth() / 3) * 3, 1);
    else start.setDate(start.getDate() - 6);
    const span = end.getTime() - start.getTime();
    $$(".chart-labels span").forEach((label, index, labels) => {
      const date = new Date(start.getTime() + span * index / (labels.length - 1));
      label.textContent = date.toLocaleDateString("en-US", { month: "short", day: "2-digit" }).toUpperCase();
    });
  }

  function applySettings() {
    const settings = readStored(STORE.settings, {});
    $("#voiceSetting").checked = settings.voiceOutput !== false;
    $("#memorySetting").checked = Boolean(settings.memory);
    $("#memoryToggle").textContent = settings.memory ? "Memory on" : "Memory off";
    $("#motionSetting").checked = Boolean(settings.reducedMotion);
    $("#aiBackendUrl").value = Object.prototype.hasOwnProperty.call(settings, "aiBackendUrl")
      ? settings.aiBackendUrl
      : AI_SERVICE.endpoint;
    AI_SERVICE.setEndpoint($("#aiBackendUrl").value);
    if (settings.voice) $("#voiceSelect").value = settings.voice;
    document.body.classList.toggle("reduced-motion", Boolean(settings.reducedMotion));
    savedMessages = settings.memory ? readStored(STORE.messages, []) : [];
    conversationHistory = savedMessages.map((item) => ({
      role: item.role,
      content: item.text,
    }));
    if (settings.memory && savedMessages.length) {
      savedMessages.forEach((item) => renderChatMessage(item.role, item.text, false));
    } else {
      renderChatMessage("assistant", "Hello, I’m FRIDAY. I can help you understand the sample alerts, review suspicious text safely, or share practical defensive guidance. This is a local demo assistant; no AI model or security feed is connected.", false);
    }
    updateVoiceList();
  }

  function installEvents() {
    document.addEventListener("click", (event) => {
      const nav = event.target.closest("[data-page]");
      if (nav) navigate(nav.dataset.page);
      const alertControl = event.target.closest("[data-alert-id]");
      if (alertControl) alertDetails(alertControl.dataset.alertId);
      const courseControl = event.target.closest("[data-course]");
      if (courseControl) {
        const course = courses[Number(courseControl.dataset.course)];
        modal({ kicker: `CYBER LAB · ${course.level}`, title: course.title, content: `<p class="modal-copy">${escapeHtml(course.lesson)}</p><p class="tiny-note">Learning guidance only. Practice in systems you own or have explicit authorization to use.</p>`, actions: [{ label: "Got it", className: "button button-gold", onClick: closeModal }] });
      }
      const recommendation = event.target.closest("[data-recommendation]");
      if (recommendation) {
        recommendation.outerHTML = '<span class="sample-status">REVIEWED LOCALLY</span>';
        showToast("Marked reviewed in this browser only.");
      }
    });

    $("#menuToggle").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
    $("#profileInfo").addEventListener("click", () => showToast("Personal local demo workspace · no account authentication is configured."));
    $("#notificationsButton").addEventListener("click", () => {
      const openCount = alerts.filter((alert) => stateFor(alert) !== "resolved").length;
      modal({
        kicker: "SIMULATION · NOTIFICATIONS",
        title: "Illustrative alerts",
        content: `<div class="modal-detail"><strong>${openCount} OPEN SAMPLE ALERT${openCount === 1 ? "" : "S"}</strong><span>These notifications come from the bundled demo dataset and browser-local status changes. No live system generated them.</span></div><div class="modal-detail"><strong>NO LIVE FEED</strong><span>No device, account, network, SIEM, or threat-intelligence service is connected.</span></div>`,
        actions: [
          { label: "Close", className: "button button-outline", onClick: closeModal },
          { label: "Review demo alerts", className: "button button-gold", onClick: () => { closeModal(); navigate("threats"); } },
        ],
      });
    });
    $("#modalClose").addEventListener("click", closeModal);
    $("#modalBackdrop").addEventListener("click", (event) => { if (event.target === $("#modalBackdrop")) closeModal(); });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });
    $("#alertSearch").addEventListener("input", renderAlerts);
    $("#severityFilter").addEventListener("change", renderAlerts);
    $("#statusFilter").addEventListener("change", renderAlerts);
    $("#runAssessment").addEventListener("click", runDemoAssessment);
    $("#generateReportTop").addEventListener("click", () => { navigate("reports"); });
    $("#downloadReport").addEventListener("click", downloadReport);
    $("#downloadReportInline").addEventListener("click", downloadReport);
    $("#chatForm").addEventListener("submit", (event) => { event.preventDefault(); submitPrompt($("#chatInput").value); });
    $$(".suggestion").forEach((button) => button.addEventListener("click", () => submitPrompt(button.dataset.prompt)));
    $("#coreLaunch").addEventListener("click", () => navigate("assistant"));
    $("#voiceToggle").addEventListener("click", toggleRecognition);
    $("#voiceButton").addEventListener("click", toggleRecognition);
    $("#clearChat").addEventListener("click", () => {
      resetChatBusyState();
      $("#chatMessages").replaceChildren();
      savedMessages = [];
      conversationHistory = [];
      writeStored(STORE.messages, []);
      renderChatMessage("assistant", "New conversation started. I’m ready to help with defensive security questions.", true);
      showToast("Conversation cleared.");
    });
    $("#memoryToggle").addEventListener("click", () => {
      const enabled = !$("#memorySetting").checked;
      $("#memorySetting").checked = enabled;
      $("#memoryToggle").textContent = enabled ? "Memory on" : "Memory off";
      const settings = readStored(STORE.settings, {});
      settings.memory = enabled;
      writeStored(STORE.settings, settings);
      if (enabled) {
        savedMessages = conversationHistory.map((item) => ({ role: item.role, text: item.content }));
        writeStored(STORE.messages, savedMessages.slice(-30));
      } else {
        resetChatBusyState();
        savedMessages = [];
        conversationHistory = [];
        try { localStorage.removeItem(STORE.messages); } catch { showToast("Could not clear saved conversation storage."); }
      }
      showToast(enabled ? "Conversation memory enabled in this browser." : "Conversation memory disabled; saved conversation cleared.");
    });

    $$(".tab").forEach((tab) => tab.addEventListener("click", () => {
      $$(".tab").forEach((item) => item.classList.toggle("active", item === tab));
      $$(".analyzer-tab").forEach((panel) => panel.classList.toggle("active", panel.id === `tab-${tab.dataset.tab}`));
    }));
    $("#analyzeMessage").addEventListener("click", () => analyzeMessage($("#messageInput").value));
    $("#analyzeUrl").addEventListener("click", () => analyzeUrl($("#urlInput").value));
    $("#browseFile").addEventListener("click", () => $("#logFile").click());
    $("#logFile").addEventListener("change", (event) => inspectSelectedFile(event.target.files[0]));
    $("#uploadZone").addEventListener("dragover", (event) => { event.preventDefault(); $("#uploadZone").classList.add("drag-over"); });
    $("#uploadZone").addEventListener("dragleave", () => $("#uploadZone").classList.remove("drag-over"));
    $("#uploadZone").addEventListener("drop", (event) => { event.preventDefault(); $("#uploadZone").classList.remove("drag-over"); inspectSelectedFile(event.dataTransfer.files[0]); });
    $("#analyzeLog").addEventListener("click", () => { if (uploadedText) analyzeLog(uploadedText, $("#logFile").files[0]?.name || "Selected file"); });

    $("#monitorToggle").addEventListener("click", (event) => {
      monitoring = !monitoring;
      event.currentTarget.textContent = monitoring ? "◉ Pause demo stream" : "◉ Activate demo monitoring";
      event.currentTarget.classList.toggle("button-gold", monitoring);
      if (monitoring) {
        sampleStreamTimer = window.setInterval(() => {
          const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          const row = document.createElement("div");
          row.className = "stream-event";
          row.innerHTML = `<span class="stream-time">${escapeHtml(time)}</span><i class="stream-indicator"></i><span class="stream-description">Illustrative demo heartbeat received<small>System · local simulation</small></span><span class="status-badge resolved">SAMPLE</span>`;
          const stream = $("#monitorStream");
          stream.prepend(row);
          while (stream.children.length > 8) stream.lastElementChild.remove();
        }, 4000);
        showToast("Demo stream activated. Displaying local sample events only.");
      } else {
        window.clearInterval(sampleStreamTimer);
        sampleStreamTimer = null;
        showToast("Demo stream paused. No real monitoring was active.");
      }
    });
    $("#runVulnReview").addEventListener("click", () => {
      showToast("Sample checklist refreshed. No software or hosts were scanned.");
      $("#runVulnReview").textContent = "✓ Sample review complete";
      $("#vulnLastReview").textContent = "Just now";
    });
    $("#createIncidentPlan").addEventListener("click", () => {
      modal({ kicker: "INCIDENT RESPONSE · DRAFT", title: "Local response plan", content: `<p class="modal-copy">1. Record the alert and preserve evidence.<br>2. Verify affected accounts or devices through an authorized channel.<br>3. Contact your designated incident lead.<br>4. Agree on containment before making changes.<br>5. Document recovery and follow-up actions.</p><p class="tiny-note">Draft only. No notification or system action has been performed.</p>`, actions: [{ label: "Close", className: "button button-outline", onClick: closeModal }, { label: "Download plan", className: "button button-gold", onClick: () => { const blob = new Blob(["FRIDAY INCIDENT RESPONSE PLAN\\n\\nPreserve evidence.\\nVerify scope.\\nContact your incident lead.\\nConfirm authorization before containment.\\nDocument recovery.\\n"], { type: "text/plain" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "friday-incident-response-plan.txt"; link.click(); URL.revokeObjectURL(link.href); closeModal(); showToast("Draft plan downloaded."); } }] });
    });
    $$(".response-action").forEach((button) => button.addEventListener("click", () => {
      const action = button.dataset.action;
      const detail = action === "notify"
        ? ["Draft alert notification", "Review the affected system, time, known evidence, and recipient list. Send notifications only through an approved organizational process."]
        : action === "account"
          ? ["Account protection checklist", "Use a trusted device to change a potentially exposed password; revoke unfamiliar sessions; enable MFA; check recovery methods; and contact your provider if access is lost."]
          : ["Containment guidance", "Preserve logs first when safe, consult your incident lead, understand operational impact, and isolate or restrict only systems you own or are explicitly authorized to manage."];
      modal({ kicker: "DEFENSIVE ACTION · GUIDANCE", title: detail[0], content: `<p class="modal-copy">${escapeHtml(detail[1])}</p><p class="tiny-note">FRIDAY has not changed any account, device, or network.</p>`, actions: [{ label: "Understood", className: "button button-gold", onClick: closeModal }] });
    }));

    $("#chartRange").addEventListener("click", (event) => {
      const ranges = [
        ["Illustrative · 7d", "Last 7 days"],
        ["Illustrative · 30d", "Last 30 days"],
        ["Illustrative · Quarter", "This quarter"],
      ];
      const current = event.currentTarget.firstChild.textContent.trim();
      const index = ranges.findIndex(([label]) => current === label);
      const next = ranges[(index + 1) % ranges.length];
      event.currentTarget.innerHTML = `${next[0]} <span>⌄</span>`;
      const range = next[1];
      setChartLabels(range);
      showToast("Only illustrative date labels changed; the chart dataset did not change.");
    });
    $("#saveAIBackend").addEventListener("click", () => {
      let aiBackendUrl;
      try {
        aiBackendUrl = backendEndpoint($("#aiBackendUrl").value);
      } catch (error) {
        showToast(error.message);
        $("#aiBackendUrl").focus();
        return;
      }
      const settings = readStored(STORE.settings, {});
      settings.aiBackendUrl = aiBackendUrl;
      if (!writeStored(STORE.settings, settings)) return;
      resetChatBusyState();
      AI_SERVICE.setEndpoint(aiBackendUrl);
      checkAIBackend();
      showToast(aiBackendUrl
        ? "Backend URL saved. Checking service configuration."
        : "Backend URL cleared. FRIDAY will use labeled local demo guidance.");
    });
    $("#saveSettings").addEventListener("click", () => {
      let aiBackendUrl;
      try {
        aiBackendUrl = backendEndpoint($("#aiBackendUrl").value);
      } catch (error) {
        showToast(error.message);
        $("#aiBackendUrl").focus();
        return;
      }
      const settings = {
        voiceOutput: $("#voiceSetting").checked,
        memory: $("#memorySetting").checked,
        reducedMotion: $("#motionSetting").checked,
        voice: $("#voiceSelect").value,
        aiBackendUrl,
      };
      if (!writeStored(STORE.settings, settings)) return;
      resetChatBusyState();
      AI_SERVICE.setEndpoint(aiBackendUrl);
      checkAIBackend();
      document.body.classList.toggle("reduced-motion", $("#motionSetting").checked);
      $("#memoryToggle").textContent = $("#memorySetting").checked ? "Memory on" : "Memory off";
      if ($("#memorySetting").checked) {
        savedMessages = conversationHistory.map((item) => ({ role: item.role, text: item.content }));
        writeStored(STORE.messages, savedMessages.slice(-30));
      } else {
        resetChatBusyState();
        savedMessages = [];
        conversationHistory = [];
        try { localStorage.removeItem(STORE.messages); } catch { showToast("Could not clear saved conversation storage."); }
      }
      showToast("Preferences saved in this browser.");
    });
    $("#clearLocalData").addEventListener("click", () => {
      modal({ kicker: "PRIVACY CONTROL", title: "Clear local FRIDAY data?", content: '<p class="modal-copy">This removes FRIDAY preferences, alert statuses, and any saved conversation from this browser. It does not affect external accounts or systems.</p>', actions: [{ label: "Cancel", className: "button button-outline", onClick: closeModal }, { label: "Clear local data", className: "button button-gold", onClick: () => { Object.values(STORE).forEach((key) => localStorage.removeItem(key)); closeModal(); window.location.reload(); } }] });
    });
  }

  function init() {
    const now = new Date();
    $("#briefingDate").textContent = now.toLocaleDateString("en-US", {
      timeZone: "Africa/Lusaka",
      weekday: "long",
      month: "long",
      day: "numeric",
    }).toUpperCase();
    $("#reportDate").textContent = now.toLocaleDateString("en-US", {
      timeZone: "Africa/Lusaka",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).toUpperCase();
    updateLusakaGreeting();
    window.setInterval(updateLusakaGreeting, 30000);
    setChartLabels("Last 7 days");
    renderAlerts();
    renderActivity();
    renderRecommendations();
    renderPlaybook();
    renderCourses();
    installEvents();
    applySettings();
    checkAIBackend();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.addEventListener?.("voiceschanged", updateVoiceList);
      window.speechSynthesis.onvoiceschanged = updateVoiceList;
    }
    if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
      $("#voiceState").textContent = "VOICE INPUT NOT SUPPORTED";
    }
  }

  init();
})();
