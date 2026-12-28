import type { ScenarioDefinition } from "@/types/scenario";

const SQLI_HEAD =
  "POST /login HTTP/1.1\nHost: portal.example.com\nContent-Type: application/x-www-form-urlencoded";
const SQLI_BODY = "username=admin' OR '1'='1' --&password=anything";
const SQLI_PAYLOAD = "admin' OR '1'='1' --";
const SQLI_IDX = SQLI_BODY.indexOf(SQLI_PAYLOAD);

export const sqliAuthBypassScenario: ScenarioDefinition = {
  id: "sqli-auth-bypass",
  name: "SQL Injection",
  subtitle: "Login bypass via string concatenation",
  category: "web",
  severity: "critical",
  primaryPhase: 3,
  tags: ["OWASP A03", "CWE-89", "MITRE T1190"],
  overview: {
    fullName: "SQL Injection Authentication Bypass",
    description:
      "When user input is concatenated directly into a SQL query string instead of using bound parameters, specially crafted quotes and boolean operators alter the query's AST and trick the database into returning the first user record.",
    facts: [
      { label: "Category", value: "Web / AppSec (OWASP A03)" },
      { label: "Weakness", value: "CWE-89 (SQL Injection)" },
      { label: "ATT&CK", value: "T1190 (Exploit Public-Facing App)" },
      { label: "Target", value: "PostgreSQL / Auth Query" },
      { label: "Mitigation", value: "Parameterized Queries ($1, $2)" },
    ],
  },
  legend: [
    { tone: "amber", label: "Untrusted Input" },
    { tone: "red", label: "Mutated SQL / Exploit" },
    { tone: "green", label: "Parameterized / Blocked" },
    { tone: "violet", label: "WAF / DB Telemetry" },
  ],
  mitigation: {
    title: "Replace string interpolation with parameterized queries",
    language: "sql",
    vulnerableSnippet: `-- Vulnerable: input changes SQL syntax tree
const sql = "SELECT id, role FROM users WHERE username = '" + user + "' AND pass = '" + pass + "'";`,
    secureSnippet: `-- Secure: database compiles query plan before binding values
const res = await db.query(
  "SELECT id, role FROM users WHERE username = $1 AND pass_hash = $2",
  [user, hashedPass]
);`,
    explanation:
      "Parameterized queries send the SQL structure and the user values separately, so quotes inside input are treated strictly as literal data—never SQL syntax.",
  },
  branches: {
    attack: {
      nodes: ["attacker", "internet", "web-server", "database"],
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Transit" },
        "web-server": { name: "Auth API", address: "203.0.113.10" },
        database: { name: "Users DB", address: "10.0.20.30" },
      },
      latency: {
        "attacker-internet": 0.014,
        "internet-web-server": 0.016,
        "web-server-database": 0.003,
      },
      steps: [
        {
          index: 0,
          title: "Submit Tautology Payload",
          summary: "Inject quote and OR '1'='1' into username",
          detail:
            "The attacker submits admin' OR '1'='1' -- in the login form to break out of the single-quoted SQL string literal and comment out the password check.",
          killChainPhase: 3,
          focusNodes: ["attacker", "web-server"],
          nodeStates: {
            attacker: { badge: "SQLI", tone: "attacker" },
          },
          facts: [
            { label: "Vector", value: "POST /login (username)" },
            { label: "Comment Token", value: "-- truncates password check" },
          ],
        },
        {
          index: 1,
          title: "Concatenated Query Hits DB",
          summary: "Database evaluates WHERE ... OR TRUE",
          detail:
            "Auth API builds an unsafe string query and sends it to PostgreSQL. Because '1'='1' always evaluates to true, the WHERE clause matches the admin row without checking the password.",
          killChainPhase: 4,
          focusNodes: ["web-server", "database"],
          nodeStates: {
            "web-server": { badge: "UNSAFE SQL", tone: "compromised" },
            database: { badge: "BYPASSED", tone: "compromised" },
          },
          facts: [
            { label: "Executed SQL", value: "WHERE username='admin' OR '1'='1' --" },
            { label: "Matched Row", value: "id=1, role=admin" },
          ],
        },
        {
          index: 2,
          title: "Session Cookie Issued as Admin",
          summary: "Attacker logs in with zero credentials",
          detail:
            "Auth API treats the returned row as a valid authentication and returns Set-Cookie with an administrator session token.",
          killChainPhase: 5,
          focusNodes: ["attacker", "web-server", "database"],
          nodeStates: {
            attacker: { badge: "ADMIN SESSION", tone: "attacker" },
          },
          facts: [
            { label: "Impact", value: "Full Auth Bypass" },
            { label: "Privilege", value: "role=admin" },
          ],
        },
      ],
      events: [
        {
          id: "sqli-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          to: "web-server",
          tone: "amber",
          packetLabel: "POST /login (admin' OR '1'='1' --)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: "POST /login username=admin' OR '1'='1' --",
            sizeLabel: "245 B",
            status: "suspicious",
          },
          inspector: {
            kind: "http",
            seenOn: "Public edge → Auth API",
            direction: "request",
            rawHead: SQLI_HEAD,
            rawBody: SQLI_BODY,
            highlights: [
              {
                start: SQLI_HEAD.length + 2 + SQLI_IDX,
                end: SQLI_HEAD.length + 2 + SQLI_IDX + SQLI_PAYLOAD.length,
                label: "SQL Tautology Injection",
                tone: "danger",
                explanation:
                  "Single quote closes the string literal; OR '1'='1' forces true; '--' comments out AND password=... check.",
              },
            ],
            decodedSections: [
              {
                title: "Resulting SQL AST",
                entries: [
                  { key: "Intended", value: "WHERE username = ? AND pass = ?", tone: "green" },
                  {
                    key: "Actual",
                    value: "WHERE username = 'admin' OR '1'='1' --' AND pass = 'anything'",
                    tone: "red",
                  },
                ],
              },
            ],
          },
        },
        {
          id: "sqli-atk-2",
          stepIndex: 1,
          type: "packet",
          from: "web-server",
          to: "database",
          tone: "red",
          packetLabel: "SELECT ... WHERE username='admin' OR '1'='1'",
          row: {
            no: 2,
            timeSec: 0.031,
            source: "203.0.113.10",
            destination: "10.0.20.30",
            protocol: "PGSQL",
            info: "Query: SELECT id, role FROM users WHERE username='admin' OR '1'='1' --",
            sizeLabel: "162 B",
            status: "exploit",
          },
        },
        {
          id: "sqli-atk-3",
          stepIndex: 1,
          type: "packet",
          from: "database",
          to: "web-server",
          tone: "red",
          packetLabel: "Row: { id: 1, role: 'admin' }",
          quick: true,
          row: {
            no: 3,
            timeSec: 0.034,
            source: "10.0.20.30",
            destination: "203.0.113.10",
            protocol: "PGSQL",
            info: "DataRow: id=1, username=admin, role=admin",
            sizeLabel: "96 B",
            status: "exploit",
          },
        },
        {
          id: "sqli-atk-4",
          stepIndex: 2,
          type: "packet",
          from: "web-server",
          to: "attacker",
          tone: "red",
          packetLabel: "302 Found + Set-Cookie: session=admin",
          row: {
            no: 4,
            timeSec: 0.064,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 302 Found (Authenticated as admin)",
            sizeLabel: "290 B",
            status: "exploit",
          },
        },
      ],
      outro: {
        title: "Authentication Bypassed",
        subtitle: "Data and code mixed inside a single SQL string",
        summary:
          "Because the SQL engine parsed attacker-supplied quotes as syntax rather than data, the password verification clause was neutralized.",
        facts: [
          { label: "Root Cause", value: "String concatenation in SQL" },
          { label: "Primary Fix", value: "Prepared statements ($1, $2)" },
        ],
      },
    },
    defend: {
      nodes: ["attacker", "waf", "web-server", "database", "siem"],
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        waf: { name: "WAF", address: "203.0.113.5" },
        "web-server": { name: "Auth API", address: "203.0.113.10" },
        database: { name: "Users DB", address: "10.0.20.30" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-waf": 0.015,
        "waf-web-server": 0.004,
        "web-server-database": 0.003,
        "web-server-siem": 0.005,
      },
      steps: [
        {
          index: 0,
          title: "Parameterized Query Neutralizes Input",
          summary: "Input reaches Auth API safely bound as $1",
          detail:
            "Even if an attacker bypasses edge filters, the Auth API passes username as a bound parameter ($1). PostgreSQL searches literally for a user named \"admin' OR '1'='1' --\".",
          killChainPhase: 4,
          focusNodes: ["web-server", "database"],
          nodeStates: {
            "web-server": { badge: "BIND $1", tone: "defense" },
            database: { badge: "0 ROWS", tone: "defense" },
          },
          facts: [
            { label: "Protocol", value: "PGSQL Parse + Bind" },
            { label: "Matched Rows", value: "0" },
          ],
        },
        {
          index: 1,
          title: "Login Rejected & Attempt Logged",
          summary: "401 Unauthorized returned; alert sent to SIEM",
          detail:
            "Authentication fails cleanly with 401 Unauthorized while telemetry logs the suspicious SQL pattern.",
          killChainPhase: 7,
          focusNodes: ["attacker", "web-server", "siem"],
          nodeStates: {
            attacker: { badge: "401 DENIED", tone: "neutral" },
            siem: { badge: "LOGGED", tone: "defense" },
          },
          facts: [
            { label: "Response", value: "401 Unauthorized" },
            { label: "Bypass Possible?", value: "No" },
          ],
        },
      ],
      events: [
        {
          id: "sqli-def-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          to: "web-server",
          tone: "amber",
          packetLabel: "POST /login (admin' OR '1'='1' --)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: "POST /login username=admin' OR '1'='1' --",
            sizeLabel: "245 B",
            status: "suspicious",
          },
        },
        {
          id: "sqli-def-2",
          stepIndex: 0,
          type: "packet",
          from: "web-server",
          to: "database",
          tone: "green",
          packetLabel: "Bind $1 = literal string",
          row: {
            no: 2,
            timeSec: 0.022,
            source: "203.0.113.10",
            destination: "10.0.20.30",
            protocol: "PGSQL",
            info: "Parse: SELECT ... WHERE username = $1 | Bind $1 = \"admin' OR '1'='1' --\"",
            sizeLabel: "178 B",
            status: "normal",
          },
        },
        {
          id: "sqli-def-3",
          stepIndex: 1,
          type: "alert",
          from: "web-server",
          to: "siem",
          tone: "violet",
          packetLabel: "SIEM Telemetry: SQLI_PATTERN_OBSERVED",
          row: {
            no: 3,
            timeSec: 0.027,
            source: "203.0.113.10",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "Auth failed cleanly; SQL tautology signature logged",
            sizeLabel: "210 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Prepared Statement + Auth Telemetry",
            action: "BLOCK",
            severity: "medium",
            ruleId: "AUTH-SQLI-PARAM",
            ruleName: "Parameterized Query Prevents Syntax Injection",
            matchedInput: "admin' OR '1'='1' --",
            explanation:
              "PostgreSQL extended query protocol separates Parse (SQL structure) from Bind (literal parameter bytes), making syntax breakout impossible.",
          },
        },
        {
          id: "sqli-def-4",
          stepIndex: 1,
          type: "block",
          from: "web-server",
          to: "attacker",
          tone: "green",
          packetLabel: "401 Unauthorized",
          row: {
            no: 4,
            timeSec: 0.045,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 401 Unauthorized (Invalid credentials)",
            sizeLabel: "148 B",
            status: "blocked",
          },
        },
      ],
      outro: {
        title: "Injection Neutralized",
        subtitle: "Code and data stayed strictly separated",
        summary:
          "Prepared statements make SQL injection structurally impossible regardless of quotes or boolean operators in user input.",
        facts: [
          { label: "Mechanism", value: "Extended Query Parse + Bind" },
          { label: "Outcome", value: "0 rows matched, 401 returned" },
        ],
      },
    },
  },
};
