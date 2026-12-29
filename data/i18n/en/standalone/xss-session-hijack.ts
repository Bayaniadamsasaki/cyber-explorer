import type { FullEnTranslation } from "../types";

export const XSS_SESSION_HIJACK_EN: FullEnTranslation = {
  name: "Stored XSS",
  subtitle: "Script injection & session hijacking",
  overview: {
    fullName: "Stored Cross-Site Scripting (XSS) to Session Hijacking",
    description:
      "An attacker persists malicious HTML/JavaScript in the application database (for example, a comment field). Every victim who loads that page executes the script in their browser and exfiltrates their session cookie to the attacker's server.",
    facts: [
      { label: "Category", value: "Web / AppSec (OWASP A03)" },
      { label: "Weakness", value: "CWE-79 (Improper Neutralization)" },
      { label: "ATT&CK", value: "T1185 (Browser Session Hijacking)" },
      { label: "Vector", value: "Unescaped HTML comments" },
      { label: "Mitigation", value: "Output Encoding + CSP + HttpOnly" },
    ],
  },
  mitigation: {
    title: "Apply automatic HTML escaping + HttpOnly cookies + strict CSP",
    vulnerableSnippet: `// Vulnerable: injects raw input into the DOM
commentBox.innerHTML = comment.text;`,
    secureSnippet: `// Secure: render as plain text + HttpOnly cookie + CSP header
commentBox.textContent = comment.text;
// Set-Cookie: session=...; HttpOnly; Secure; SameSite=Lax
// Content-Security-Policy: default-src 'self'; script-src 'self'`,
    explanation:
      "Rendering via textContent/JSX escaping prevents <script> tags from executing as code. The HttpOnly flag hides document.cookie from JavaScript, and CSP blocks inline scripts as well as outbound exfiltration.",
  },
  branches: {
    attack: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Path" },
        "web-server": { name: "Web Forum", address: "203.0.113.10" },
        database: { name: "Comments DB", address: "10.0.20.30" },
        "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
        "c2-server": { name: "Collector Server", address: "198.51.100.99" },
      },
      steps: [
        {
          title: "Persist XSS Payload on Server",
          summary: "Attacker posts a comment containing a <script> tag",
          detail:
            "The attacker submits a JavaScript payload in the comment field without sanitization, and the Web Forum saves it verbatim into the database.",
          nodeStates: {
            attacker: "INJECT",
            database: "STORED",
          },
          facts: [
            { label: "Endpoint", value: "POST /api/comments" },
            { label: "Payload", value: "<script>fetch(...)</script>" },
          ],
        },
        {
          title: "Victim Loads Infected Page",
          summary: "Victim's browser automatically executes the script",
          detail:
            "When the victim opens the forum thread, the server renders the raw comment into HTML. The victim's browser cannot distinguish genuine app code from the attacker's script.",
          nodeStates: {
            "victim-browser": "JS EXECUTED",
          },
          facts: [
            { label: "Context", value: "Origin forum.example.com" },
            { label: "DOM Access", value: "document.cookie readable" },
          ],
        },
        {
          title: "Session Cookie Exfiltrated",
          summary: "Victim's session token is sent to Collector Server",
          detail:
            "Because the cookie lacks the HttpOnly attribute, the script reads document.cookie and transmits it to the attacker-controlled server.",
          nodeStates: {
            "c2-server": "SESSION STOLEN",
          },
          facts: [
            { label: "Impact", value: "Account Takeover (ATO)" },
            { label: "Leaked Data", value: "session=eyJ..." },
          ],
        },
      ],
      events: {
        "xss-atk-1": {
          packetLabel: "POST /api/comments (<script>...)",
          info: "POST /api/comments Stored XSS payload",
          inspector: {
            seenOn: "Public Edge → Web Forum",
            highlights: [
              {
                label: "Stored XSS Payload",
                explanation:
                  "The <script> tag will execute in every page visitor's browser if rendered directly into HTML.",
              },
            ],
          },
        },
        "xss-atk-2": {
          packetLabel: "INSERT INTO comments (raw)",
          info: "Stores <script> string without sanitization",
        },
        "xss-atk-3": {
          packetLabel: "200 OK (HTML contains <script>)",
          info: "Forum page HTML embeds malicious comment",
        },
        "xss-atk-4": {
          packetLabel: "GET /?c=session=eyJ... (Exfil)",
          info: "Script sends victim's document.cookie to attacker collector",
        },
      },
      outro: {
        title: "Victim Session Hijacked",
        subtitle: "Script executed inside the application's trusted origin",
        summary:
          "Without output encoding, HttpOnly cookies, and CSP, a single malicious comment is enough to take over every visitor's account.",
        facts: [
          { label: "Root Cause", value: "innerHTML / raw HTML" },
          { label: "Remediation", value: "Escaping + CSP + HttpOnly" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        waf: { name: "WAF", address: "203.0.113.5" },
        "web-server": { name: "Web Forum", address: "203.0.113.10" },
        "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "HTML Escaped & CSP Header Active",
          summary: "<script> is encoded as &lt;script&gt;",
          detail:
            "The application HTML-entity-encodes output on render and sends Content-Security-Policy headers along with HttpOnly cookies.",
          nodeStates: {
            "web-server": "ESCAPED + CSP",
            "victim-browser": "SECURE",
          },
          facts: [
            { label: "Encoding", value: "&lt;script&gt; renders as text" },
            { label: "Cookie Flag", value: "HttpOnly; Secure" },
          ],
        },
        {
          title: "CSP Violation Report Dispatched",
          summary: "Browser blocks execution & notifies report endpoint",
          detail:
            "Even if a markup injection flaw exists, CSP blocks inline scripts and connect-src 'self' stops exfiltration while sending telemetry to SIEM.",
          nodeStates: {
            siem: "CSP REPORT",
          },
          facts: [
            { label: "Script Execution", value: "Blocked" },
            { label: "Cookie Leak", value: "0 bytes" },
          ],
        },
      ],
      events: {
        "xss-def-1": {
          packetLabel: "200 OK (Escaped + CSP + HttpOnly)",
          info: "Comment safely escaped + CSP header active",
        },
        "xss-def-2": {
          packetLabel: "CSP Violation Report → SIEM",
          info: "CSP blocked inline script & exfiltration",
          inspector: {
            telemetry: {
              sensor: "Browser Content Security Policy",
              ruleName: "Block Inline Scripts & Outbound Exfiltration",
              matchedInput: "script-src 'self'; connect-src 'self'",
              explanation:
                "Output encoding neutralizes HTML tags, HttpOnly hides cookies from JS, and CSP provides a final safety net in the browser.",
            },
          },
        },
      },
      outro: {
        title: "XSS Prevented in Depth",
        subtitle: "Output encoding + CSP + HttpOnly stopped session hijacking",
        summary:
          "With these three layers of defense, the comment payload renders harmlessly as plain text and user sessions stay protected.",
        facts: [
          { label: "Layer 1", value: "Contextual HTML Escaping" },
          { label: "Layers 2 & 3", value: "HttpOnly Cookie + CSP" },
        ],
      },
    },
  },
};
