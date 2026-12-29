import type { CompactEnTranslation } from "./types";

export const WEB_PACK_EN: Record<string, CompactEnTranslation> = {
  "path-traversal": {
    subtitle: "Read system files via ../..",
    fullName: "Directory / Path Traversal (Arbitrary File Read)",
    description:
      "The application concatenates a filename parameter directly into a filesystem path without normalization, allowing ../ sequences to escape the public directory and read /etc/passwd.",
    targetLabel: "File Download Endpoint",
    mitigationSummary: "path.resolve() + directory prefix check",
    nodeNames: {
      "web-server": { name: "Web File Server" },
    },
    attackFlow: {
      step1Title: "Send Traversal ../../../etc/passwd",
      step1Summary: "Escape the upload root folder",
      step1Detail:
        "The attacker sends ?file=../../../../etc/passwd to climb up the server directory tree.",
      step1Badge: "TRAVERSAL",
      step2Title: "System File Contents Exposed",
      step2Summary: "Server returns /etc/passwd to the attacker",
      step2Detail:
        "Because no directory boundary check is enforced, the server reads and returns a sensitive OS file.",
      step2Badge: "FILE LEAKED",
      packet1Label: "GET /download?file=../../../etc/passwd",
      packet1Info: "GET /download?file=../../../../etc/passwd",
      packet2Label: "200 OK (root:x:0:0:...)",
      packet2Info: "Contents of /etc/passwd returned in the response",
      httpHighlightLabel: "Path Traversal Sequence",
      httpHighlightExplanation:
        "The ../ sequences escape /var/app/uploads and climb to the root filesystem.",
      outroTitle: "System File Read Successfully",
      outroSubtitle: "Path was not canonicalized before readFile",
      outroSummary:
        "Always resolve paths with path.resolve() and verify the result remains prefixed by the allowed base directory.",
    },
    defendFlow: {
      stepTitle: "Canonical Path Validation Blocks ../",
      stepSummary: "Server rejects paths outside the uploads folder",
      stepDetail:
        "path.resolve() detects the final path escapes /var/app/uploads and returns 403.",
      guardBadge: "PATH GUARD",
      sensor: "File Handler + WAF",
      ruleName: "Block Path Traversal Outside Root Directory",
      explanation:
        "Using path.basename() or verifying resolvedPath.startsWith(BASE_DIR + path.sep) closes the traversal flaw.",
      mitigationHint:
        "Use randomized file IDs (UUIDs) instead of raw user-supplied path names.",
      blockPacketLabel: "403 Forbidden (Invalid Path)",
      blockInfo: "HTTP/1.1 403 Forbidden",
      outroTitle: "Path Traversal Blocked",
      outroSubtitle: "Server filesystem remains isolated",
      outroSummary:
        "Path normalization and extension allowlisting stop arbitrary system file reads.",
    },
    mitigation: {
      title: "Canonicalize paths and verify the base directory prefix",
      explanation:
        "path.basename strips directory components and the prefix check guarantees the file stays inside the sandbox.",
    },
  },

  "command-injection": {
    subtitle: "Execute shell commands via user input",
    fullName: "OS Command Injection (Remote Code Execution)",
    description:
      "The backend invokes the system shell (/bin/sh -c) with user-supplied parameters. Metacharacters such as ; or | allow an attacker to inject additional OS commands.",
    targetLabel: "Diagnostic Utility / Ping API",
    mitigationSummary: "execFile() without shell + strict validation",
    nodeNames: {
      "web-server": { name: "Diagnostics API" },
    },
    attackFlow: {
      step1Title: "Inject Shell Metacharacters",
      step1Summary: "Input host=127.0.0.1;id is sent to the API",
      step1Detail:
        "The attacker appends a semicolon (;) and an OS command right after the IP address.",
      step1Badge: "RCE PAYLOAD",
      step2Title: "Shell Executes Attacker Command",
      step2Summary: "OS command output is returned to the client",
      step2Detail:
        "Because child_process.exec spawns /bin/sh, the second command executes with the application process privileges.",
      step2Badge: "RCE ACHIEVED",
      packet1Label: "POST /api/ping (host=1.1.1.1; id)",
      packet1Info: "Command injection payload ; id && whoami",
      packet2Label: "200 OK (uid=1000(node) ...)",
      packet2Info: "OS shell output leaked in the HTTP response",
      httpHighlightLabel: "Shell Command Separator",
      httpHighlightExplanation:
        "The semicolon instructs the shell to execute a second command after ping finishes.",
      outroTitle: "Remote Code Execution Achieved",
      outroSubtitle: "Shell metacharacters executed arbitrary OS commands",
      outroSummary:
        "Avoid invoking a shell (exec); use native APIs or execFile with an explicit argument array.",
    },
    defendFlow: {
      stepTitle: "execFile() Without Shell + IP Validation",
      stepSummary: "Non-IP input is rejected & arguments bypass the shell",
      stepDetail:
        "Regex/net.isIP validation rejects ';' and execFile invokes the binary directly without a shell.",
      guardBadge: "NO-SHELL",
      sensor: "App Input Guard + WAF",
      ruleName: "Reject Shell Metacharacters & Enforce execFile",
      explanation:
        "execFile passes arguments directly to the execve syscall without interpreting shell metacharacters.",
      mitigationHint:
        "Use native libraries (net/dns) instead of wrapping OS CLI binaries.",
      blockPacketLabel: "400 Bad Request (Invalid IP Format)",
      blockInfo: "HTTP/1.1 400 Bad Request",
      outroTitle: "Command Injection Prevented",
      outroSubtitle: "No secondary shell execution occurs",
      outroSummary:
        "Strict IP format validation and argument-array execution eliminate the RCE risk.",
    },
    mitigation: {
      title: "Use execFile with an argument array & validate IP format",
      secureSnippet: `if (!net.isIP(host)) throw new Error("Invalid IP");
execFile("/bin/ping", ["-c", "1", host], { shell: false });`,
      explanation:
        "shell: false disables interpretation of metacharacters like ;, |, &&, and backticks.",
    },
  },

  "xxe-injection": {
    subtitle: "Arbitrary file read via XML External Entity",
    fullName: "XML External Entity (XXE) File Disclosure",
    description:
      "An XML parser with DTD and External Entities enabled processes attacker-supplied <!ENTITY> declarations, embedding local server file contents into the parsed XML output.",
    targetLabel: "XML / SVG Import Endpoint",
    mitigationSummary: "Disable DTD & External Entities",
    nodeNames: {
      "web-server": { name: "XML Parser API" },
    },
    attackFlow: {
      step1Title: "Send XML with <!ENTITY SYSTEM>",
      step1Summary: "Entity declaration points to file:///etc/passwd",
      step1Detail:
        "The attacker embeds a DOCTYPE and external entity inside the XML request body.",
      step1Badge: "XXE DTD",
      step2Title: "Parser Expands Entity with Local File",
      step2Summary: "File contents are reflected in the app response",
      step2Detail:
        "The parser reads the local file and includes it when the XML element is returned.",
      step2Badge: "FILE READ",
      packet1Label: "POST /api/import (<!ENTITY xxe ...>)",
      packet1Info: "XML payload referencing SYSTEM file:///etc/passwd",
      packet2Label: "200 OK (Local file contents reflected)",
      packet2Info: "XML response contains the contents of the system file",
      httpHighlightLabel: "External Entity Declaration",
      httpHighlightExplanation:
        "The XML parser resolves the file:// URI whenever DTD processing remains enabled.",
      outroTitle: "File Disclosure via XXE",
      outroSubtitle: "XML DTD feature abused for LFI/SSRF",
      outroSummary:
        "Disable DOCTYPE/DTD across all XML parsers or migrate the endpoint to JSON.",
    },
    defendFlow: {
      stepTitle: "Parser Disables DTD & External Entities",
      stepSummary: "Documents containing <!DOCTYPE> are rejected immediately",
      stepDetail:
        "Setting disallow-doctype-decl=true makes the parser reject the XXE payload before entity evaluation.",
      guardBadge: "DTD OFF",
      sensor: "XML Parser Guard",
      ruleName: "Reject XML DOCTYPE & External Entities",
      explanation:
        "Disabling DTDs and external entities completely stops both XXE disclosure and Billion Laughs DoS attacks.",
      mitigationHint:
        "Prefer JSON for new APIs unless XML is strictly required.",
      blockPacketLabel: "400 Bad Request (DTD Forbidden)",
      blockInfo: "XML parser rejected the DOCTYPE declaration",
      outroTitle: "XXE Successfully Prevented",
      outroSubtitle: "Parser operates without filesystem access",
      outroSummary:
        "Disabling DTD processing closes XML-based LFI and SSRF vectors.",
    },
    mitigation: {
      title: "Disable DOCTYPE and external entity support in the XML parser",
      explanation:
        "Rejecting DOCTYPE at the start of parsing prevents external entity resolution.",
    },
  },

  "ssti-rce": {
    subtitle: "Template expression injection {{7*7}}",
    fullName: "Server-Side Template Injection (SSTI)",
    description:
      "The application dynamically constructs a template string from user input and compiles it in a template engine (such as Jinja2 or EJS), causing {{...}} expressions to execute on the server.",
    targetLabel: "Email / PDF Render Engine",
    mitigationSummary: "Pass data as context, never as template string",
    nodeNames: {
      "web-server": { name: "Template Engine" },
    },
    attackFlow: {
      step1Title: "Probe Expression {{7*7}} in Input",
      step1Summary: "Engine evaluates the expression to 49",
      step1Detail:
        "The attacker supplies {{7*7}} in the template field and observes 49 rendered in the output.",
      step1Badge: "PROBED 49",
      step2Title: "Escalate to Subclass Object / RCE",
      step2Summary: "Execute OS commands through template context",
      step2Detail:
        "The attacker traverses internal Python/JS object properties to invoke system commands.",
      step2Badge: "TEMPLATE RCE",
      packet1Label: "POST /render ({{ self.__init__.__globals__ }})",
      packet1Info: "SSTI payload executing expressions on the server",
      packet2Label: "200 OK (OS Execution Output)",
      packet2Info: "Shell command output rendered into the response page",
      httpHighlightLabel: "Evaluated Template Expression",
      httpHighlightExplanation:
        "User input is concatenated into a raw template string instead of being passed as a context variable.",
      outroTitle: "Server Compromised via SSTI",
      outroSubtitle: "User input was treated as executable template code",
      outroSummary:
        "Always use static template files and pass user input strictly through context parameters.",
    },
    defendFlow: {
      stepTitle: "Separate Template & Context Parameters",
      stepSummary: "{{7*7}} renders literally as plain text",
      stepDetail:
        "The engine renders a static template with auto-escaping enabled, binding user input only as a data variable.",
      guardBadge: "SANDBOXED",
      sensor: "Template Sandbox + WAF",
      ruleName: "Disallow Dynamic Template Compilation from User Input",
      explanation:
        "Template context variables are never re-evaluated as executable code expressions.",
      mitigationHint:
        "Use a logic-less template engine (e.g., Mustache) when users must customize layouts.",
      blockPacketLabel: "200 OK (Safe Literal Text)",
      blockInfo: "Input rendered as plain text without expression evaluation",
      outroTitle: "SSTI Execution Prevented",
      outroSubtitle: "User input remains strictly confined as data",
      outroSummary:
        "Avoiding renderString(userInput) eliminates the entire SSTI attack surface.",
    },
    mitigation: {
      title: "Use static template files and pass input as context variables",
      explanation:
        "renderFile only loads and compiles template structure from trusted files.",
    },
  },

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

  "nosql-injection": {
    subtitle: "Bypass MongoDB login via $ne operator",
    fullName: "NoSQL Operator Injection Authentication Bypass",
    description:
      "The authentication API passes req.body JSON objects directly into a MongoDB query (db.users.findOne). An attacker sends {$ne: ''} operators to match the admin account without knowing the password.",
    targetLabel: "Node.js + MongoDB Login API",
    mitigationSummary: "Strict String Type Validation (Zod)",
    nodeNames: {
      "web-server": { name: "Auth API" },
      database: { name: "MongoDB" },
    },
    attackFlow: {
      step1Title: "Send MongoDB $ne Operator in JSON",
      step1Summary: 'password: {"$ne": ""} matches any password',
      step1Detail:
        "The attacker submits JSON containing $ne and $gt query operators instead of a plain text string.",
      step1Badge: "NOSQL $NE",
      step2Title: "MongoDB Returns Admin Document",
      step2Summary: "Login succeeds without knowing the password",
      step2Detail:
        "Because MongoDB evaluates the {$ne: ''} object as a 'not equal' operator, the admin account matches immediately.",
      step2Badge: "AUTH BYPASS",
      packet1Label: 'POST /login {"password":{"$ne":""}}',
      packet1Info: "NoSQL query operator injected in JSON request body",
      packet2Label: 'db.users.findOne({user:"admin",pass:{$ne:""}})',
      packet2Info: "Administrator document returned by MongoDB",
      httpHighlightLabel: "NoSQL Query Operator",
      httpHighlightExplanation:
        "findOne accepts the {$ne: ''} object and matches rows where password is non-empty.",
      outroTitle: "Authentication Bypassed via NoSQL Injection",
      outroSubtitle: "JSON input was not validated as a primitive string",
      outroSummary:
        "Validate all input fields with Zod/Joi schemas enforcing string primitives and reject $-prefixed keys.",
    },
    defendFlow: {
      stepTitle: "String Type Validation & '$' Operator Sanitization",
      stepSummary: "Non-string input rejected with 400 Bad Request",
      stepDetail:
        "Schema validation guarantees username and password are pure strings before reaching the MongoDB driver.",
      guardBadge: "TYPE GUARD",
      sensor: "JSON Type Validator + WAF",
      ruleName: "Enforce Primitive Types & Reject '$' NoSQL Operators",
      explanation:
        "Rejecting object values on string fields (typeof val === 'string') completely closes NoSQL operator injection.",
      mitigationHint:
        "Enable sanitizeFilter in Mongoose and avoid the $where operator.",
      blockPacketLabel: "400 Bad Request (Expected String)",
      blockInfo: "$ne operator object rejected by schema validator",
      outroTitle: "NoSQL Injection Prevented",
      outroSubtitle: "Only literal string values reach the database query",
      outroSummary:
        "Strict type validation at the API boundary stops database operator injection.",
    },
    mitigation: {
      title: "Validate string types with Zod before querying MongoDB",
      explanation:
        'z.string() rejects object payloads such as {"$ne": ""}.',
    },
  },

  "lfi-log-poisoning": {
    subtitle: "Poison access logs then include for RCE",
    fullName: "Local File Inclusion (LFI) Chained with Log Poisoning RCE",
    description:
      "A PHP application uses include($_GET['page']), leaving it vulnerable to LFI. The attacker writes a PHP tag into the User-Agent header so it is recorded in access.log, then includes /var/log/nginx/access.log to execute code.",
    targetLabel: "PHP App with Dynamic Include",
    mitigationSummary: "Static Page Allowlist + Non-Exec Logs",
    nodeNames: {
      "web-server": { name: "PHP Web + Logs" },
      "app-server": { name: "OS Shell Server" },
    },
    attackFlow: {
      step1Title: "Poison access.log via User-Agent Header",
      step1Summary: "Send PHP payload in User-Agent to write it into logs",
      step1Detail:
        "The attacker sends a normal request with User-Agent set to <?php system($_GET['c']); ?>, which the web server logs to access.log.",
      step1Badge: "LOG POISON",
      step2Title: "Include access.log to Trigger RCE",
      step2Summary: "?page=../../../var/log/nginx/access.log&c=id",
      step2Detail:
        "PHP include() parses the poisoned log file as PHP code and executes the attacker's OS command.",
      step2Badge: "LFI → RCE",
      packet1Label: "GET / (User-Agent: <?php system(...) ?>)",
      packet1Info: "PHP payload written into /var/log/nginx/access.log",
      packet2Label: "GET /?page=../../access.log&c=id → EXEC",
      packet2Info: "PHP include() executes the poisoned log entry as shell code",
      httpHighlightLabel: "Include Poisoned Log File",
      httpHighlightExplanation:
        "Combining unvalidated include() with User-Agent log writes escalates LFI into full remote code execution.",
      outroTitle: "LFI Escalated to Full RCE",
      outroSubtitle: "Server log file executed as a PHP script",
      outroSummary:
        "Never pass user input to include/require; use a static page-key allowlist or lookup map.",
    },
    defendFlow: {
      stepTitle: "Static Page Allowlist & Log Read Isolation",
      stepSummary: "Non-allowlisted input rejected & PHP cannot read /var/log",
      stepDetail:
        "The router resolves ?page= via a static dictionary and open_basedir confines PHP to the application directory.",
      guardBadge: "PAGE ALLOWLIST",
      sensor: "App Router Guard + WAF",
      ruleName: "Block Dynamic File Inclusion & Restrict open_basedir",
      explanation:
        "A static switch/map blocks traversal while open_basedir prevents reading system log directories.",
      mitigationHint:
        "Use a modern template engine and restrict www-data read permissions on /var/log.",
      blockPacketLabel: "403 Forbidden (Page Not Allowed)",
      blockInfo: "Page parameter outside the allowlist was immediately rejected",
      outroTitle: "LFI & Log Poisoning Blocked",
      outroSubtitle: "No system files or logs can be included",
      outroSummary:
        "Page allowlisting and directory isolation stop LFI-to-RCE escalation.",
    },
    mitigation: {
      title: "Replace dynamic include with a static page allowlist map",
      vulnerableSnippet: `// Vulnerable PHP: include($_GET['page'] . '.php');`,
      secureSnippet: `// Secure: explicit allowlist map (or static switch)
const PAGES: Record<string, string> = { home: "home.html", about: "about.html" };
const target = PAGES[pageKey] ?? "404.html";`,
      explanation:
        "User input acts solely as a dictionary key, never as part of a filesystem path.",
    },
  },

  "zero-day-exploit": {
    subtitle: "Exploit a newly discovered flaw before a patch exists",
    fullName: "Unpatched Zero-Day RCE vs Virtual Patching & Runtime Sandbox",
    description:
      "An attacker discovers a novel code-execution vulnerability in a production web framework before the vendor releases a patch or CVE signature. Without virtual patching and a runtime sandbox, the app is compromised immediately.",
    targetLabel: "Edge Framework / App Runtime",
    mitigationSummary: "WAF Virtual Patching + Seccomp / EDR",
    nodeNames: {
      "web-server": { name: "App Framework (0-Day)" },
      "app-server": { name: "Runtime Container" },
    },
    attackFlow: {
      step1Title: "Send 0-Day Payload with No CVE Signature",
      step1Summary: "Traditional WAF rules do not recognize the new pattern",
      step1Detail:
        "The attacker sends a novel exploit payload to an application parser endpoint. Without a CVE signature, traffic passes through to the backend.",
      step1Badge: "0-DAY PAYLOAD",
      step2Title: "Framework Compromised & Spawns OS Shell",
      step2Summary: "Application executes code inside the runtime container",
      step2Detail:
        "The parsing flaw executes malicious bytecode, causing the app to spawn a child shell process on the server.",
      step2Badge: "0-DAY RCE",
      packet1Label: "POST /api/render (Novel 0-Day Gadget)",
      packet1Info: "Zero-day payload evades conventional WAF signatures",
      packet2Label: "Spawn /bin/sh from Web Process (Unpatched)",
      packet2Info: "Unexpected OS command execution before vendor patch release",
      httpHighlightLabel: "Novel Zero-Day Exploit Vector",
      httpHighlightExplanation:
        "Because the vulnerability is undisclosed, standard AV/WAF signatures lack a specific pattern for this header or gadget.",
      outroTitle: "Zero-Day Successfully Exploited System",
      outroSubtitle: "Reliance on static signatures failed to stop a novel attack",
      outroSummary:
        "Deploy anomaly-based WAF virtual patching, behavioral RASP/EDR runtime blocking, and non-root seccomp containers.",
    },
    defendFlow: {
      stepTitle: "WAF Virtual Patching + Seccomp Sandbox Block Shell Spawn",
      stepSummary: "Behavioral anomaly & execve() syscall blocked without a patch",
      stepDetail:
        "The WAF deploys a rapid virtual patch on risky parameters while the container runtime (seccomp/EDR) blocks Node/Java from spawning /bin/sh.",
      guardBadge: "VIRTUAL PATCH",
      sensor: "RASP / EDR Runtime + Virtual Patch WAF",
      ruleName: "Block Web Process Shell Spawn & Apply Virtual Patching",
      matchedInput:
        "Web worker attempted to call execve('/bin/sh') while processing input",
      explanation:
        "Behavioral defense (process tree anomaly & syscall filtering) blocks zero-day RCE even before a vendor patch exists.",
      mitigationHint:
        "Run containers with readOnlyRootFilesystem, a non-root user, and a strict seccomp profile.",
      blockPacketLabel: "SIGKILL + 403 Blocked by Runtime Guard",
      blockInfo: "Shell execution blocked by RASP/Seccomp & critical alert sent",
      outroTitle: "Zero-Day Neutralized Without Waiting for Patch",
      outroSubtitle: "Behavioral defense-in-depth foiled the novel RCE",
      outroSummary:
        "Virtual patching and runtime containment protect apps during the critical window before an official patch arrives.",
    },
    mitigation: {
      title: "Harden container runtime (non-root, seccomp) + edge WAF virtual patch",
      explanation:
        "Restricting process privileges and syscalls prevents zero-day payloads from writing files or spawning a shell.",
    },
  },
};
