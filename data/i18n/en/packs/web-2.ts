import type { CompactEnTranslation } from "../types";

export const WEB_PACK_EN_2: Record<string, CompactEnTranslation> = {
  "insecure-deserialization": {
    name: "Deserialization RCE",
    subtitle: "Malicious serialized objects (Gadget chain)",
    fullName: "Insecure Deserialization Gadget Chain RCE",
    description:
      "The application deserializes untrusted cookies or binary/YAML payloads using a parser that automatically invokes dangerous constructors or magic methods (gadget chains).",
    targetLabel: "Cookie / Session State",
    mitigationSummary: "Use JSON + Schema Validation / HMAC",
    nodeNames: {
      "web-server": { name: "App Server" },
    },
    attackFlow: {
      step1Title: "Send Forged Serialized Object",
      step1Summary: "Cookie contains a serialized gadget payload",
      step1Detail:
        "The attacker replaces the state cookie with a serialized object that triggers a server-side class gadget.",
      step1Badge: "GADGET",
      step2Title: "Code Executes During Deserialize()",
      step2Summary: "Payload runs before type validation",
      step2Detail:
        "When the app calls unserialize/pickle.loads, the gadget chain invokes the OS shell.",
      step2Badge: "RCE VIA OBJECT",
      packet1Label: "GET /dashboard (Cookie: state=rO0ABX...)",
      packet1Info: "Serialized object gadget embedded in cookie",
      packet2Label: "Outbound Shell / RCE Triggered",
      packet2Info: "Gadget triggered code execution during deserialization",
      httpHighlightLabel: "Untrusted Serialized Object",
      httpHighlightExplanation:
        "Native object deserialization automatically instantiates arbitrary classes.",
      outroTitle: "RCE via Insecure Deserialization",
      outroSubtitle: "Unsigned serialized objects were trusted by the server",
      outroSummary:
        "Replace native object serialization (pickle/Java/PHP serialize) with JSON and strict schema validation.",
    },
    defendFlow: {
      stepTitle: "Switch to JSON + HMAC Signature Verification",
      stepSummary: "Non-JSON payloads or invalid HMACs are rejected",
      stepDetail:
        "The server only calls JSON.parse() after verifying an HMAC-SHA256 signature on the token.",
      guardBadge: "JSON + HMAC",
      sensor: "Session Verifier",
      ruleName: "Reject Unverified Binary/Object Serialization",
      matchedInput: "State cookie without a valid HMAC signature",
      explanation:
        "JSON only represents primitive data types (strings, numbers, arrays, plain objects) without executing class methods.",
      mitigationHint:
        "Store session state server-side (e.g., Redis) and send only an opaque random ID to the client.",
      blockPacketLabel: "400 Bad Request (Invalid Signature)",
      blockInfo: "Deserialization rejected before object parsing",
      outroTitle: "Deserialization Flaw Closed",
      outroSubtitle: "Pure data format with no class instantiation",
      outroSummary:
        "Using JSON with cryptographic signatures stops gadget chain attacks.",
    },
    mitigation: {
      title: "Use JSON.parse after HMAC verification; avoid pickle/unserialize",
      explanation:
        "Schema validation (such as Zod) guarantees the parsed data matches the expected shape.",
    },
  },

  "open-redirect": {
    subtitle: "URL redirection to a phishing domain",
    fullName: "Open Redirect for Phishing & Token Theft",
    description:
      "The ?next= or ?redirect= parameter accepts arbitrary external URLs, letting attackers distribute trusted domain links that immediately redirect victims to a phishing site.",
    targetLabel: "Login / Redirect Endpoint",
    mitigationSummary: "Relative path / trusted host allowlist",
    nodeNames: {
      "web-server": { name: "Login Portal" },
      "c2-server": { name: "Phishing Site" },
    },
    attackFlow: {
      step1Title: "Send Official Domain Link + ?next=Evil",
      step1Summary: "Victim trusts the initial legitimate URL",
      step1Detail:
        "The victim clicks https://portal.example.com/login?next=https://evil.example.",
      step1Badge: "LURE",
      step2Title: "Server Responds 302 to Phishing Site",
      step2Summary: "Location header points to the attacker domain",
      step2Detail:
        "After login or immediately on request, the browser is redirected to a fake credential-harvesting page.",
      step2Badge: "302 PHISH",
      packet1Label: "GET /login?next=https://198.51.100.99",
      packet1Info: "The next parameter contains an external URL",
      packet2Label: "302 Found → Location: https://198.51.100.99",
      packet2Info: "Victim is redirected to the phishing site",
      httpHighlightLabel: "External Redirect URL",
      httpHighlightExplanation:
        "The server issues a 302 Location to an external URL without checking a trusted host allowlist.",
      outroTitle: "Open Redirection Exploited",
      outroSubtitle: "Official domain reputation leveraged for phishing",
      outroSummary:
        "Restrict redirects to internal relative paths (starting with '/' and not '//') or an explicit domain allowlist.",
    },
    defendFlow: {
      stepTitle: "Relative Path Validation & Host Allowlist",
      stepSummary: "External redirects fall back to the home page",
      stepDetail:
        "The server validates the destination URL; any host outside the allowlist is blocked and redirected to '/'.",
      guardBadge: "URL ALLOWLIST",
      sensor: "Redirect Validator",
      ruleName: "Block Redirects to External Origins",
      explanation:
        "Prevents bypasses like //evil.com or https:evil.com by comparing parsedUrl.origin.",
      mitigationHint:
        "Use a fixed lookup ID map (e.g., ?to=dashboard) instead of accepting full URLs.",
      blockPacketLabel: "302 Found → /dashboard (Safe)",
      blockInfo: "External redirect replaced with a safe default path",
      outroTitle: "Open Redirect Closed",
      outroSubtitle: "Users are never redirected to foreign domains",
      outroSummary:
        "Origin verification ensures redirects always remain within the application domain.",
    },
    mitigation: {
      title: "Verify redirect URL origin or enforce relative paths",
      explanation:
        "Checking u.origin blocks protocol-relative bypass tricks such as //evil.com.",
    },
  },

  "http-smuggling": {
    subtitle: "CL.TE proxy & backend desynchronization",
    fullName: "HTTP Request Smuggling (CL.TE Desynchronization)",
    description:
      "The front-end proxy uses Content-Length while the backend uses Transfer-Encoding: chunked. Disagreement over request boundaries lets leftover payload bytes smuggle into the next user's request queue.",
    targetLabel: "Reverse Proxy + HTTP/1.1 Backend",
    mitigationSummary: "End-to-End HTTP/2 & Reject Ambiguous Headers",
    nodeNames: {
      waf: { name: "Front Proxy" },
      "app-server": { name: "Backend App" },
    },
    attackFlow: {
      step1Title: "Send Ambiguous CL + TE Request",
      step1Summary: "Includes both Content-Length and Transfer-Encoding",
      step1Detail:
        "The proxy forwards the full payload by Content-Length, while the backend stops reading at the '0' chunk.",
      step1Badge: "CL.TE DESYNC",
      step2Title: "Smuggled Request Poisons the Queue",
      step2Summary: "GET /admin prefix attaches to the victim's request",
      step2Detail:
        "The leftover bytes are parsed as the start of a new request by the backend and collide with another user's session.",
      step2Badge: "POISONED QUEUE",
      packet1Label: "POST / (CL:13 + TE:chunked)",
      packet1Info: "Ambiguous request smuggling a hidden request in its body",
      packet2Label: "Smuggled GET /admin → Backend",
      packet2Info: "Backend executes the smuggled request prefix",
      httpHighlightLabel: "Smuggled Request",
      httpHighlightExplanation:
        "The backend stops at '0\\n\\n' and interprets the remaining bytes as a brand-new HTTP request.",
      outroTitle: "HTTP Queue Successfully Smuggled",
      outroSubtitle: "Proxy and backend disagreed on message length",
      outroSummary:
        "Use HTTP/2 to the backend or reject any request containing both Content-Length and Transfer-Encoding.",
    },
    defendFlow: {
      stepTitle: "HTTP/2 Normalization & Reject Ambiguous Headers",
      stepSummary: "Proxy rejects combined CL + TE with 400",
      stepDetail:
        "The reverse proxy rejects requests with both headers or speaks HTTP/2 upstream using explicit binary framing.",
      guardBadge: "HTTP/2 STRICT",
      sensor: "Edge Reverse Proxy",
      ruleName: "Reject Requests with Both Content-Length & Transfer-Encoding",
      explanation:
        "HTTP/2 uses explicit binary frame lengths, eliminating ambiguity from text-based length headers.",
      mitigationHint:
        "Disable HTTP/1.1 connection reuse between proxy and backend if HTTP/2 upgrade is not possible.",
      blockPacketLabel: "400 Bad Request (Ambiguous Framing)",
      blockInfo: "HTTP/1.1 400 Bad Request",
      outroTitle: "Request Smuggling Foiled",
      outroSubtitle: "Request boundaries remain strictly enforced",
      outroSummary:
        "Rejecting duplicate framing headers and enforcing end-to-end HTTP/2 eliminates desynchronization.",
    },
    mitigation: {
      title: "Reject requests with both CL & TE and enable upstream HTTP/2",
      vulnerableSnippet: `proxy_http_version 1.1; # without normalizing ambiguous headers`,
      secureSnippet: `proxy_http_version 2.0;
# Reject requests with both Content-Length and Transfer-Encoding headers`,
      explanation:
        "HTTP/2 defines unambiguous binary frame lengths.",
    },
  },

  "graphql-batching": {
    subtitle: "Deeply nested queries & massive alias batching",
    fullName: "GraphQL Nested Query & Alias Batching Abuse",
    description:
      "Without query depth limits or cost budgets, an attacker sends thousands of aliases or circular relationships in a single HTTP POST, exhausting server CPU and database connection pools.",
    targetLabel: "/graphql Endpoint",
    mitigationSummary: "Query Depth Limit + Complexity Cost",
    nodeNames: {
      "web-server": { name: "GraphQL API" },
      database: { name: "Database" },
    },
    attackFlow: {
      step1Title: "Send Nested Query & 500 Aliases",
      step1Summary: "A single HTTP request triggers thousands of resolvers",
      step1Detail:
        "The attacker sends deeply nested user { friends { friends { ... } } } queries repeated with distinct aliases.",
      step1Badge: "DEEP QUERY",
      step2Title: "N+1 Query Spike Overwhelms DB",
      step2Summary: "CPU & DB connection pool saturated",
      step2Detail:
        "Resolvers fire thousands of parallel SQL queries, severely degrading service availability.",
      step2Badge: "CPU 100%",
      packet1Label: "POST /graphql (Depth 12 + 500 Aliases)",
      packet1Info: "GraphQL query with exponential computational cost",
      packet2Label: "10,000+ SQL Joins → Database",
      packet2Info: "Resolvers flood the database connection pool",
      httpHighlightLabel: "Alias Batching Abuse",
      httpHighlightExplanation:
        "Aliases allow hundreds of mutations or queries to execute within a single HTTP request.",
      outroTitle: "GraphQL Resources Exhausted",
      outroSubtitle: "One request triggered thousand-fold backend load",
      outroSummary:
        "Enforce query depth limits, complexity analysis, and disable introspection in production.",
    },
    defendFlow: {
      stepTitle: "Enforce Depth Limit & Cost Budget",
      stepSummary: "High-cost queries are rejected before execution",
      stepDetail:
        "AST validation middleware computes the complexity score before resolvers run and rejects queries exceeding the quota.",
      guardBadge: "COST LIMIT",
      sensor: "GraphQL Security Plugin",
      ruleName: "Reject GraphQL Queries Exceeding Max Depth/Cost",
      explanation:
        "Static AST validation halts expensive queries before they ever reach resolvers or the database.",
      mitigationHint:
        "Use Persisted Queries in production so only pre-approved queries can execute.",
      blockPacketLabel: "400 Query Too Complex",
      blockInfo: "Query exceeding complexity budget was rejected",
      outroTitle: "GraphQL Abuse Prevented",
      outroSubtitle: "CPU and database load remain stable",
      outroSummary:
        "Complexity analysis and persisted queries protect GraphQL endpoint availability.",
    },
    mitigation: {
      title: "Add depthLimit and query complexity analyzer",
      explanation:
        "Validation rules run during the AST parse phase before any resolver executes.",
    },
  },
};
