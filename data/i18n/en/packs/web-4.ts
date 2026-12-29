import type { CompactEnTranslation } from "../types";

export const WEB_PACK_EN_4: Record<string, CompactEnTranslation> = {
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
