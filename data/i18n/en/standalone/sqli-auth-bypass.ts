import type { FullEnTranslation } from "../types";

export const SQLI_AUTH_BYPASS_EN: FullEnTranslation = {
  name: "SQL Injection",
  subtitle: "Authentication bypass via string concatenation",
  overview: {
    fullName: "Authentication Bypass via SQL Injection",
    description:
      "When user input is concatenated directly into a SQL query string without bound parameters, quotes and logical operators alter the query syntax so the database approves login without checking the password.",
    facts: [
      { label: "Category", value: "Web / AppSec (OWASP A03)" },
      { label: "Weakness", value: "CWE-89 (SQL Injection)" },
      { label: "ATT&CK", value: "T1190 (Exploit Public-Facing Application)" },
      { label: "Target", value: "PostgreSQL / Auth Query" },
      { label: "Mitigation", value: "Parameterized Queries ($1, $2)" },
    ],
  },
  mitigation: {
    title: "Replace string interpolation with parameterized queries",
    vulnerableSnippet: `-- Vulnerable: input alters SQL syntax structure
const sql = "SELECT id, role FROM users WHERE username = '" + user + "' AND pass = '" + pass + "'";`,
    secureSnippet: `-- Secure: database compiles query before binding values
const res = await db.query(
  "SELECT id, role FROM users WHERE username = $1 AND pass_hash = $2",
  [user, hashedPass]
);`,
    explanation:
      "Parameterized queries send SQL structure and input values separately, so quotes in user input are treated strictly as literal data—never as SQL commands.",
  },
  branches: {
    attack: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Path" },
        "web-server": { name: "Login API", address: "203.0.113.10" },
        database: { name: "Users DB", address: "10.0.20.30" },
      },
      steps: [
        {
          title: "Send Tautology Payload",
          summary: "Inject quote and OR '1'='1' into username",
          detail:
            "The attacker submits admin' OR '1'='1' -- in the login form to close the SQL string literal and comment out the rest of the password check.",
          nodeStates: {
            attacker: "SQLI",
          },
          facts: [
            { label: "Vector", value: "POST /login (username)" },
            { label: "Comment Token", value: "-- truncates password check" },
          ],
        },
        {
          title: "Concatenated Query Hits DB",
          summary: "Database evaluates WHERE ... OR TRUE",
          detail:
            "The Login API builds an unsafe query string and sends it to PostgreSQL. Because '1'='1' always evaluates to true, the WHERE clause returns the admin row without verifying the password.",
          nodeStates: {
            "web-server": "VULN SQL",
            database: "BREACHED",
          },
          facts: [
            { label: "Executed SQL", value: "WHERE username='admin' OR '1'='1' --" },
            { label: "Matched Row", value: "id=1, role=admin" },
          ],
        },
        {
          title: "Admin Session Cookie Issued",
          summary: "Attacker logs in without a valid password",
          detail:
            "The Login API treats the returned row as a valid authentication and issues a Set-Cookie header containing an administrator session token.",
          nodeStates: {
            attacker: "ADMIN SESSION",
          },
          facts: [
            { label: "Impact", value: "Full Authentication Bypass" },
            { label: "Privilege", value: "role=admin" },
          ],
        },
      ],
      events: {
        "sqli-atk-1": {
          packetLabel: "POST /login (admin' OR '1'='1' --)",
          info: "POST /login username=admin' OR '1'='1' --",
          inspector: {
            seenOn: "Public Edge → Login API",
            highlights: [
              {
                label: "SQL Tautology Injection",
                explanation:
                  "The quote closes the string literal; OR '1'='1' forces a true condition; '--' comments out the trailing AND password=... check.",
              },
            ],
            decodedSections: [
              {
                title: "Query AST Mutation",
                entries: [
                  { key: "Intended", value: "WHERE username = ? AND pass = ?" },
                  {
                    key: "Actual",
                    value: "WHERE username = 'admin' OR '1'='1' --' AND pass = 'anything'",
                  },
                ],
              },
            ],
          },
        },
        "sqli-atk-2": {
          packetLabel: "SELECT ... WHERE username='admin' OR '1'='1'",
          info: "Query: SELECT id, role FROM users WHERE username='admin' OR '1'='1' --",
        },
        "sqli-atk-3": {
          packetLabel: "Row: { id: 1, role: 'admin' }",
          info: "DataRow: id=1, username=admin, role=admin",
        },
        "sqli-atk-4": {
          packetLabel: "302 Found + Set-Cookie: session=admin",
          info: "HTTP/1.1 302 Found (Authenticated as admin)",
        },
      },
      outro: {
        title: "Authentication Bypassed",
        subtitle: "Data and commands mixed inside a single SQL string",
        summary:
          "Because the SQL engine interpreted the attacker's quotes as command syntax, password verification was completely bypassed.",
        facts: [
          { label: "Root Cause", value: "String concatenation in SQL" },
          { label: "Primary Fix", value: "Prepared statements ($1, $2)" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        waf: { name: "WAF", address: "203.0.113.5" },
        "web-server": { name: "Login API", address: "203.0.113.10" },
        database: { name: "Users DB", address: "10.0.20.30" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "Parameterized Query Neutralizes Input",
          summary: "Input is sent to the API as bound parameter $1",
          detail:
            "Even if it bypasses edge filters, the Login API passes username as parameter $1. PostgreSQL literally searches for a user named \"admin' OR '1'='1' --\".",
          nodeStates: {
            "web-server": "BIND $1",
            database: "0 ROWS",
          },
          facts: [
            { label: "Protocol", value: "PGSQL Parse + Bind" },
            { label: "Matched Rows", value: "0" },
          ],
        },
        {
          title: "Login Rejected & Attempt Logged",
          summary: "401 response returned; alert sent to SIEM",
          detail:
            "Authentication fails cleanly with 401 Unauthorized while telemetry logs the suspicious SQL pattern.",
          nodeStates: {
            attacker: "401 REJECTED",
            siem: "LOGGED",
          },
          facts: [
            { label: "Response", value: "401 Unauthorized" },
            { label: "Bypassable?", value: "No" },
          ],
        },
      ],
      events: {
        "sqli-def-1": {
          packetLabel: "POST /login (admin' OR '1'='1' --)",
          info: "POST /login username=admin' OR '1'='1' --",
        },
        "sqli-def-2": {
          packetLabel: "Bind $1 = literal string",
          info: "Parse: SELECT ... WHERE username = $1 | Bind $1 = \"admin' OR '1'='1' --\"",
        },
        "sqli-def-3": {
          packetLabel: "SIEM Telemetry: SQLI_PATTERN_OBSERVED",
          info: "Login failed safely; SQL tautology signature logged",
          inspector: {
            telemetry: {
              sensor: "Prepared Statement + Auth Telemetry",
              ruleName: "Parameterized Query Prevents Syntax Injection",
              matchedInput: "admin' OR '1'='1' --",
              explanation:
                "PostgreSQL's extended query protocol separates the Parse phase (SQL structure) from Bind (parameter values), making syntax manipulation impossible.",
            },
          },
        },
        "sqli-def-4": {
          packetLabel: "401 Unauthorized",
          info: "HTTP/1.1 401 Unauthorized (Invalid credentials)",
        },
      },
      outro: {
        title: "Injection Neutralized",
        subtitle: "Code and data remain strictly separated",
        summary:
          "Prepared statements make SQL injection structurally impossible even when input contains quotes or logical operators.",
        facts: [
          { label: "Mechanism", value: "Extended Query Parse + Bind" },
          { label: "Outcome", value: "0 rows matched, returned 401" },
        ],
      },
    },
  },
};
