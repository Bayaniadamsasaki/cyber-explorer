import type { CompactEnTranslation } from "../types";

export const WEB_PACK_EN_1: Record<string, CompactEnTranslation> = {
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
};
