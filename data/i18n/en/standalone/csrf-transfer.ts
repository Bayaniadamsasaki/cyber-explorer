import type { FullEnTranslation } from "../types";

export const CSRF_TRANSFER_EN: FullEnTranslation = {
  subtitle: "Forced state-changing action via victim session cookie",
  overview: {
    fullName: "Cross-Site Request Forgery (CSRF) on Funds Transfer",
    description:
      "When an application relies solely on session cookies automatically sent by the browser without an anti-CSRF token or SameSite attribute, a malicious site can trick the victim's browser into sending sensitive POST requests to the bank.",
    facts: [
      { label: "Category", value: "Authentication & Session (OWASP A01)" },
      { label: "Weakness", value: "CWE-352 (CSRF)" },
      { label: "Condition", value: "Cookie without SameSite + no Anti-CSRF" },
      { label: "Mitigation", value: "SameSite=Lax/Strict + X-CSRF-Token" },
    ],
  },
  mitigation: {
    title: "Enable SameSite=Lax/Strict on cookies & verify Anti-CSRF token",
    vulnerableSnippet: `// Vulnerable: only checks session cookie without Origin / CSRF token
app.post("/api/transfer", requireSessionCookie, transferHandler);`,
    secureSnippet: `// Secure: SameSite=Lax cookie + X-CSRF-Token & Origin header validation
res.cookie("session", token, { httpOnly: true, secure: true, sameSite: "lax" });
if (req.headers["x-csrf-token"] !== req.session.csrfToken) {
  return res.status(403).json({ error: "Invalid CSRF token" });
}`,
    explanation:
      "SameSite prevents the browser from sending cookies on cross-site requests, while an anti-CSRF token ensures only forms from the official origin possess the per-session secret.",
  },
  branches: {
    attack: {
      nodeLabels: {
        attacker: { name: "Malicious Site", address: "evil-promo.example" },
        "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
        internet: { name: "Internet", address: "Public Path" },
        "web-server": { name: "Bank Server", address: "203.0.113.10" },
        database: { name: "Ledger DB", address: "10.0.20.30" },
      },
      steps: [
        {
          title: "Victim Opens Bait Website",
          summary: "Page loads a hidden POST form targeting the bank",
          detail:
            "A victim who is already logged into their bank opens a promotional link. The malicious page embeds an auto-submitting form pointing to bank.example.com/api/transfer.",
          nodeStates: {
            attacker: "FAKE FORM",
          },
          facts: [
            { label: "Source Origin", value: "evil-promo.example" },
            { label: "Victim State", value: "Already logged into Bank" },
          ],
        },
        {
          title: "Browser Automatically Attaches Cookie",
          summary: "Cross-site request carries a valid session cookie",
          detail:
            "Because the session cookie lacks a SameSite flag and the endpoint does not validate an anti-CSRF token, the Bank Server treats the request as legitimate from the victim and executes the transfer.",
          nodeStates: {
            "victim-browser": "AUTO POST",
            "web-server": "TRICKED",
            database: "BALANCE DEBITED",
          },
          facts: [
            { label: "Origin Header", value: "evil-promo.example (ignored)" },
            { label: "Impact", value: "IDR 5,000,000 transfer succeeded" },
          ],
        },
      ],
      events: {
        "csrf-atk-1": {
          packetLabel: "HTML Auto-Submit Form → bank.example.com",
          info: "Malicious site delivers page with hidden CSRF form",
        },
        "csrf-atk-2": {
          packetLabel: "POST /api/transfer (Cookie sent automatically!)",
          info: "POST /api/transfer with victim session Cookie & foreign Origin",
          inspector: {
            seenOn: "Victim Browser → Bank Server",
            highlights: [
              {
                label: "Unchecked Cross-Site Origin",
                explanation:
                  "The Origin header clearly comes from an external site, yet the server still accepts the request because the valid session cookie is attached automatically.",
              },
            ],
          },
        },
        "csrf-atk-3": {
          packetLabel: "UPDATE accounts SET balance = ...",
          info: "Transfer transaction recorded to attacker's account",
        },
      },
      outro: {
        title: "Unauthorized Transaction Executed",
        subtitle: "Ambient cookie authority abused",
        summary:
          "Browsers automatically include standard cookies for the target domain even when the request is triggered by another site.",
        facts: [
          { label: "Root Cause", value: "Missing CSRF Token & SameSite" },
          { label: "Fix", value: "SameSite=Lax + X-CSRF-Token" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Malicious Site", address: "evil-promo.example" },
        "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
        "web-server": { name: "Bank Server", address: "203.0.113.10" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "SameSite & CSRF Token Block Action",
          summary: "Request without secret token is rejected with 403",
          detail:
            "The SameSite=Lax session cookie is withheld by the browser on cross-site POSTs, and the Bank Server still rejects the request because the X-CSRF-Token header is missing.",
          nodeStates: {
            "web-server": "403 REJECT",
            siem: "CSRF BLOCKED",
          },
          facts: [
            { label: "Cookie Sent?", value: "No (SameSite=Lax)" },
            { label: "X-CSRF-Token", value: "Missing → 403" },
          ],
        },
      ],
      events: {
        "csrf-def-1": {
          packetLabel: "POST /api/transfer (No Cookie & CSRF Token)",
          info: "Browser withholds SameSite=Lax cookie on cross-site form",
        },
        "csrf-def-2": {
          packetLabel: "Alert: CSRF_TOKEN_MISSING_ORIGIN_MISMATCH",
          info: "Blocked POST from Origin evil-promo.example",
          inspector: {
            telemetry: {
              sensor: "Anti-CSRF Middleware",
              ruleName: "Reject State-Changing Requests Without Valid CSRF Token",
              matchedInput: "Origin: https://evil-promo.example | X-CSRF-Token: <empty>",
              explanation:
                "Third-party sites cannot read the CSRF token or bypass SameSite=Lax cookies, so the forged transfer fails before reaching the database.",
            },
          },
        },
        "csrf-def-3": {
          packetLabel: "403 Forbidden (Invalid CSRF)",
          info: "HTTP/1.1 403 Forbidden",
        },
      },
      outro: {
        title: "CSRF Attack Blocked",
        subtitle: "Victim balance remains safe",
        summary:
          "Combining SameSite cookies with anti-CSRF token verification ensures sensitive actions only originate from the official application pages.",
        facts: [
          { label: "Control 1", value: "SameSite=Lax / Strict" },
          { label: "Control 2", value: "Synchronizer X-CSRF-Token" },
        ],
      },
    },
  },
};
