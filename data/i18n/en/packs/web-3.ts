import type { CompactEnTranslation } from "../types";

export const WEB_PACK_EN_3: Record<string, CompactEnTranslation> = {
  "prototype-pollution": {
    subtitle: "Inject __proto__ into JS object merge",
    fullName: "JavaScript Prototype Pollution (Object.prototype)",
    description:
      "A deep-merge function that fails to filter __proto__ or constructor keys lets an attacker inject properties onto Object.prototype, corrupting authorization checks such as user.isAdmin.",
    targetLabel: "Node.js / Express API",
    mitigationSummary: "Block __proto__ / use Map / Object.create(null)",
    nodeNames: {
      "web-server": { name: "Node.js API" },
    },
    attackFlow: {
      step1Title: "Send JSON with __proto__ Key",
      step1Summary: "Payload injects isAdmin: true onto the prototype",
      step1Detail:
        'The attacker sends PATCH /profile containing {"__proto__":{"isAdmin":true}}.',
      step1Badge: "__PROTO__",
      step2Title: "All Objects Inherit isAdmin = true",
      step2Summary: "Missing-property privilege checks now pass",
      step2Detail:
        "Regular session objects lacking an own isAdmin property now inherit true from Object.prototype.",
      step2Badge: "POLLUTED",
      packet1Label: 'PATCH /profile {"__proto__":{"isAdmin":true}}',
      packet1Info: "Deep merge pollutes the global Object.prototype",
      packet2Label: "200 OK (Admin Rights via Prototype)",
      packet2Info: "req.user.isAdmin check evaluates to true",
      httpHighlightLabel: "Prototype Pollution Key",
      httpHighlightExplanation:
        "Recursive merge writes directly to target['__proto__'], mutating Object.prototype.",
      outroTitle: "Object.prototype Polluted",
      outroSubtitle: "Global property manipulation subverted authorization",
      outroSummary:
        "Always block __proto__, constructor, and prototype keys during merges or enforce strict JSON schema validation.",
    },
    defendFlow: {
      stepTitle: "Schema Validation & Prototype Key Blocking",
      stepSummary: "__proto__ keys are stripped and Object.hasOwn is used",
      stepDetail:
        "The schema validator only permits allowlisted keys ('theme') and drops dangerous prototype keys.",
      guardBadge: "KEY ALLOWLIST",
      sensor: "JSON Schema Validator",
      ruleName: "Block __proto__, constructor, and prototype Keys",
      explanation:
        "Using Zod/AJV strict schemas or Object.hasOwn prevents unexpected property inheritance.",
      mitigationHint:
        "Run Node.js with --disable-proto=throw when additional runtime hardening is needed.",
      blockPacketLabel: "400 Bad Request (Disallowed Key)",
      blockInfo: "Payload containing forbidden prototype key was rejected",
      outroTitle: "Prototype Pollution Prevented",
      outroSubtitle: "Object.prototype remains untainted",
      outroSummary:
        "Input property allowlisting and schema validation close object pollution vectors.",
    },
    mitigation: {
      title: "Filter forbidden keys or validate with a strict schema",
      explanation:
        "Explicit schema parsers strip any keys not declared in the schema.",
    },
  },

  "race-condition": {
    subtitle: "Parallel double withdrawal / coupon redemption",
    fullName: "Time-of-Check to Time-of-Use (TOCTOU) Race Condition",
    description:
      "The application checks a balance or coupon first and updates it in a separate query without database locking. Sending concurrent requests lets all transactions pass before the balance is decremented.",
    targetLabel: "Coupon Redeem / Withdrawal Endpoint",
    mitigationSummary: "Row Lock (FOR UPDATE) + Idempotency Key",
    nodeNames: {
      "web-server": { name: "Payment API" },
      database: { name: "Ledger DB" },
    },
    attackFlow: {
      step1Title: "Send 10 Concurrent Requests in Parallel",
      step1Summary: "All threads read the initial balance before deduction",
      step1Detail:
        "The attacker sends a synchronized burst of POST /redeem requests in a single TCP window so every balance check sees sufficient funds.",
      step1Badge: "BURST x10",
      step2Title: "Balance Drained & Coupon Redeemed Repeatedly",
      step2Summary: "Concurrent mutations cause double-spending",
      step2Detail:
        "The database executes repeated deductions or redeems the same coupon multiple times before status updates commit.",
      step2Badge: "DOUBLE SPEND",
      packet1Label: "10× POST /api/withdraw (Parallel)",
      packet1Info: "Parallel burst bypasses unlocked balance check",
      packet2Label: "UPDATE balance SET amt = amt - 100 (×10)",
      packet2Info: "Concurrent transactions drive balance negative or duplicate payout",
      httpHighlightLabel: "TOCTOU Race Window Target",
      httpHighlightExplanation:
        "Without an atomic conditional UPDATE or row lock, all 10 concurrent requests read sufficient balance before the first commit completes.",
      outroTitle: "Double-Spending via Race Condition",
      outroSubtitle: "TOCTOU gap between check and update was exploited",
      outroSummary:
        "Use database transactions with SELECT ... FOR UPDATE or an atomic update conditioned on WHERE balance >= amount.",
    },
    defendFlow: {
      stepTitle: "Atomic Update + Idempotency Key Block Duplicates",
      stepSummary: "Only 1 request succeeds; the rest receive 409 Conflict",
      stepDetail:
        "The DB locks the balance row with FOR UPDATE and verifies a unique Idempotency-Key per transaction.",
      guardBadge: "ROW LOCK",
      sensor: "API Idempotency Guard + DB Lock",
      ruleName: "Enforce Idempotency Key & Atomic DB Transaction",
      matchedInput: "10× POST /api/wallet/withdraw within 5ms",
      explanation:
        "Combining an atomic UPDATE ... WHERE balance >= $1 RETURNING with a Redis distributed lock stops duplicate execution.",
      mitigationHint:
        "Require an Idempotency-Key header on every financial mutation endpoint.",
      blockPacketLabel: "409 Conflict (Duplicate / Lock Busy)",
      blockInfo: "9 of 10 parallel requests rejected with 409 Conflict",
      outroTitle: "Race Condition Successfully Closed",
      outroSubtitle: "Ledger consistency holds under concurrent load",
      outroSummary:
        "Atomic DB constraints and idempotency keys guarantee each action processes exactly once.",
    },
    mitigation: {
      title: "Use atomic conditional UPDATE or SELECT FOR UPDATE",
      vulnerableSnippet: `-- Vulnerable: check in app layer then update separately
SELECT balance FROM wallets WHERE id = $1;
UPDATE wallets SET balance = balance - $2 WHERE id = $1;`,
      secureSnippet: `-- Secure: atomic update within a single transaction
UPDATE wallets SET balance = balance - $2
WHERE id = $1 AND balance >= $2
RETURNING balance;`,
      explanation:
        "The database guarantees the balance >= $2 check and deduction execute atomically with no race window.",
    },
  },

  "cors-misconfiguration": {
    subtitle: "Reflect malicious Origin + Allow-Credentials",
    fullName: "Cross-Origin Resource Sharing (CORS) Origin Reflection",
    description:
      "The API blindly echoes the request Origin header into Access-Control-Allow-Origin while setting Access-Control-Allow-Credentials: true, allowing an attacker's site to read authenticated user data via the browser.",
    targetLabel: "REST API with Session Cookies",
    mitigationSummary: "Strict Static Origin Allowlist",
    nodeNames: {
      "victim-browser": { name: "Victim Browser (on evil.site)" },
      "web-server": { name: "Account API" },
      "c2-server": { name: "Attacker Collector" },
    },
    attackFlow: {
      step1Title: "Send Cross-Origin Fetch with Credentials",
      step1Summary: "Script on evil.site sends Origin: https://evil.site",
      step1Detail:
        "When the victim visits the attacker's site, JavaScript calls fetch('https://api.example.com/me', { credentials: 'include' }).",
      step1Badge: "CORS PROBE",
      step2Title: "API Reflects Origin & Leaks Profile",
      step2Summary: "ACAO: https://evil.site + ACAC: true permits data read",
      step2Detail:
        "The browser allows evil.site scripts to read the victim's tokens/PII and exfiltrate them to the attacker's collector.",
      step2Badge: "DATA READ",
      packet1Label: "GET /api/me (Origin: https://evil.site)",
      packet1Info: "Cross-origin request carrying the victim's session cookie",
      packet2Label: "Exfil Victim Profile JSON & API Key",
      packet2Info: "Sensitive victim data sent from browser to attacker collector",
      httpHighlightLabel: "Malicious Origin Reflected by Server",
      httpHighlightExplanation:
        "The server replies with Access-Control-Allow-Origin: https://evil.site and Allow-Credentials: true, bypassing SOP.",
      outroTitle: "Account Data Read Cross-Origin",
      outroSubtitle: "Origin reflection + credentials broke the Same-Origin Policy",
      outroSummary:
        "Never dynamically reflect the Origin header or use weak regexes alongside Allow-Credentials: true.",
    },
    defendFlow: {
      stepTitle: "Explicit Origin Allowlist Rejects Foreign Domains",
      stepSummary: "Unknown origins receive no ACAO header",
      stepDetail:
        "CORS middleware matches Origin against an exact list of trusted domains and blocks foreign cross-origin reads.",
      guardBadge: "STRICT CORS",
      sensor: "CORS Middleware + Browser SOP",
      ruleName: "Reject Origins Outside Explicit Allowlist",
      explanation:
        "Without a matching Access-Control-Allow-Origin header, the browser blocks JavaScript from reading the response body.",
      mitigationHint:
        "Avoid substring regexes like origin.endsWith('example.com'), which are easily bypassed (evilexample.com).",
      blockPacketLabel: "Blocked by SOP (No ACAO Header)",
      blockInfo: "Browser blocked cross-origin response read from untrusted domain",
      outroTitle: "CORS Data Leak Prevented",
      outroSubtitle: "Same-Origin Policy protects user session data",
      outroSummary:
        "Exact origin allowlisting keeps the API safe from cross-domain data theft.",
    },
    mitigation: {
      title: "Use an exact Origin allowlist instead of reflecting req.headers.origin",
      explanation:
        "Only trusted domains that match an exact entry in the Set receive the ACAO header.",
    },
  },

  "cache-poisoning": {
    subtitle: "Poison CDN via X-Forwarded-Host header",
    fullName: "Unkeyed Header Web Cache Poisoning",
    description:
      "The origin reflects X-Forwarded-Host into a <script src> tag even though that header is excluded from the CDN Cache Key. The attacker poisons the CDN cache so every subsequent user receives a malicious script.",
    targetLabel: "CDN Edge Cache + Web Origin",
    mitigationSummary: "Strip Unkeyed Headers & Use Static Host",
    nodeNames: {
      waf: { name: "CDN Edge Cache" },
      "web-server": { name: "Origin Server" },
    },
    attackFlow: {
      step1Title: "Send Request with Spoofed X-Forwarded-Host",
      step1Summary: "Unkeyed header injects the attacker's domain",
      step1Detail:
        "The attacker requests /home?cb=1 with X-Forwarded-Host: evil.site so the HTML response loads //evil.site/app.js.",
      step1Badge: "POISON CACHE",
      step2Title: "CDN Stores & Serves Poisoned Response",
      step2Summary: "All visitors receive the XSS script from cache",
      step2Detail:
        "The CDN treats the /home cache key as identical for all users and serves the tainted response to thousands of visitors.",
      step2Badge: "CACHE POISONED",
      packet1Label: "GET /home (X-Forwarded-Host: evil.site)",
      packet1Info: "Unkeyed header manipulates asset URLs in origin response",
      packet2Label: "CDN Cache MISS → Store Evil HTML (TTL 10m)",
      packet2Info: "Origin renders <script src='//evil.site/app.js'> into cache",
      httpHighlightLabel: "Unkeyed Poison Header",
      httpHighlightExplanation:
        "The CDN keys the cache solely on URL, while the origin uses this header value to build <script> tags.",
      outroTitle: "CDN Edge Successfully Poisoned",
      outroSubtitle: "Unkeyed header distributed XSS payload to all visitors",
      outroSummary:
        "Ignore client-supplied proxy host headers and use a static canonical domain for asset URLs.",
    },
    defendFlow: {
      stepTitle: "Strip Client Proxy Headers & Pin Canonical Host",
      stepSummary: "CDN strips X-Forwarded-Host before forwarding to origin",
      stepDetail:
        "The edge proxy overwrites the host header with the canonical value and the origin uses a static PUBLIC_BASE_URL env var.",
      guardBadge: "HEADER STRIP",
      sensor: "CDN Edge Policy + WAF",
      ruleName: "Strip Unkeyed Host Headers at Edge & Use Static Base URL",
      explanation:
        "Stripping client override headers ensures cached responses can never be influenced by unkeyed input.",
      mitigationHint:
        "Enable cache key normalization or disable trust for X-Forwarded-Host.",
      blockPacketLabel: "400 / Stripped Unkeyed Header",
      blockInfo: "Client X-Forwarded-Host header stripped at the edge proxy",
      outroTitle: "Cache Poisoning Foiled",
      outroSubtitle: "CDN responses remain clean and deterministic",
      outroSummary:
        "Removing reliance on external override headers preserves CDN cache integrity.",
    },
    mitigation: {
      title: "Use a fixed canonical host and strip client X-Forwarded-Host headers",
      secureSnippet: `proxy_set_header X-Forwarded-Host $host;
# In the application, use a static BASE_URL from an environment variable`,
      explanation:
        "Never forward client-supplied X-Forwarded-Host values from public traffic to the backend.",
    },
  },
};
