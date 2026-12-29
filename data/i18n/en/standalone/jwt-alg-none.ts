import type { FullEnTranslation } from "../types";

export const JWT_ALG_NONE_EN: FullEnTranslation = {
  name: "JWT alg: none",
  subtitle: "Unsigned token forgery",
  overview: {
    fullName: "JWT Algorithm 'none' Attack & Privilege Escalation",
    description:
      "If a JWT verification library trusts the 'alg' header inside a raw client token, an attacker can switch the algorithm to 'none', alter the role claim to 'admin', and strip the cryptographic signature.",
    facts: [
      { label: "Category", value: "Authentication & IAM (OWASP A07)" },
      { label: "Weakness", value: "CWE-347 (Improper Signature Verification)" },
      { label: "ATT&CK", value: "T1550.001 (Application Access Token)" },
      { label: "Structure", value: "Header.Payload.(Empty Signature)" },
      { label: "Mitigation", value: "Pin Algorithm (algorithms: ['RS256'])" },
    ],
  },
  mitigation: {
    title: "Always enforce an explicit server-side algorithm allowlist",
    vulnerableSnippet: `// Vulnerable: blindly trusts the "alg" header from the client token
const claims = jwt.decode(token); // or verify without the algorithms option`,
    secureSnippet: `// Secure: enforce RS256 and explicitly reject alg=none
const claims = jwt.verify(token, PUBLIC_KEY, {
  algorithms: ["RS256"],
  issuer: "https://auth.example.com",
});`,
    explanation:
      "Never use jwt.decode() for authorization or let the token choose its own algorithm. Always pin jwt.verify() to a specific asymmetric or HMAC algorithm.",
  },
  branches: {
    attack: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Path" },
        "web-server": { name: "API Gateway", address: "203.0.113.10" },
        "app-server": { name: "Admin Service", address: "10.0.10.20" },
      },
      steps: [
        {
          title: "Tamper JWT Header & Claims",
          summary: "Set alg to 'none' and role to 'admin'",
          detail:
            'The attacker decodes a standard user token, changes the header to {"alg":"none"}, elevates role to "admin", and strips the signature after the second dot.',
          nodeStates: {
            attacker: "FORGED TOKEN",
          },
          facts: [
            { label: "New Header", value: '{"alg":"none","typ":"JWT"}' },
            { label: "New Payload", value: '{"sub":"1001","role":"admin"}' },
          ],
        },
        {
          title: "API Gateway Accepts Unsigned Token",
          summary: "Verifier skips signature validation",
          detail:
            "Because the API Gateway reads alg=none from the token without restricting allowed algorithms, the unsigned token is accepted as valid.",
          nodeStates: {
            "web-server": "VERIFY BYPASS",
            "app-server": "ADMIN ACCESS",
          },
          facts: [
            { label: "Endpoint", value: "GET /api/admin/users" },
            { label: "Parsed Role", value: "admin" },
          ],
        },
      ],
      events: {
        "jwt-atk-1": {
          packetLabel: "Bearer JWT (alg: none, role: admin)",
          info: "GET /api/admin/users with unsigned JWT alg=none",
          inspector: {
            seenOn: "Public Edge → API Gateway",
            highlights: [
              {
                label: "Forged JWT Token (Empty Signature)",
                explanation:
                  "Notice the section after the second dot is empty. Vulnerable servers allow empty verification when alg equals 'none'.",
              },
            ],
            decodedSections: [
              {
                title: "Decoded JWT",
                entries: [
                  {
                    key: "Header",
                    value: '{"alg":"none","typ":"JWT"}',
                    note: "Disables cryptographic validation.",
                  },
                  {
                    key: "Payload",
                    value: '{"sub":"1001","role":"admin"}',
                    note: "Privilege escalated by attacker.",
                  },
                  { key: "Signature", value: "<EMPTY>" },
                ],
              },
            ],
          },
        },
        "jwt-atk-2": {
          packetLabel: "Forward request (X-Role: admin)",
          info: "Gateway trusts role=admin claim without signature",
        },
        "jwt-atk-3": {
          packetLabel: "200 OK (Full User Directory)",
          info: "HTTP/1.1 200 OK (Sensitive admin data leaked)",
        },
      },
      outro: {
        title: "Privilege Escalation Succeeded",
        subtitle: "Token claims trusted without cryptographic verification",
        summary:
          "An attacker can impersonate any user simply by modifying Base64URL text in the JWT payload when the algorithm is not pinned server-side.",
        facts: [
          { label: "Root Cause", value: "Algorithm read from token header" },
          { label: "Remediation", value: "algorithms: ['RS256'] required" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        waf: { name: "WAF", address: "203.0.113.5" },
        "web-server": { name: "API Gateway", address: "203.0.113.10" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "Verifier Rejects alg=none",
          summary: "RS256 allowlist rejects unsigned token",
          detail:
            "The API Gateway locks jwt.verify() to RS256 only. Any token with alg=none immediately fails verification and triggers an IAM alert.",
          nodeStates: {
            "web-server": "401 REJECTED",
            siem: "FORGED TOKEN",
          },
          facts: [
            { label: "Policy", value: "algorithms: ['RS256']" },
            { label: "Status", value: "401 Unauthorized" },
          ],
        },
      ],
      events: {
        "jwt-def-1": {
          packetLabel: "Bearer JWT (alg: none)",
          info: "GET /api/admin/users with JWT alg=none",
        },
        "jwt-def-2": {
          packetLabel: "IAM Alert: JWT_DISALLOWED_ALG",
          info: "Rejected JWT alg=none (only RS256 permitted)",
          inspector: {
            telemetry: {
              sensor: "JWT Auth Verifier",
              ruleName: "Reject JWT Algorithms Outside RS256 Allowlist",
              matchedInput: 'Header {"alg":"none","typ":"JWT"}',
              explanation:
                "Server-side algorithm allowlisting ensures tokens cannot downgrade cryptography to 'none' or HS256 (key confusion).",
            },
          },
        },
        "jwt-def-3": {
          packetLabel: "401 Invalid Signature / Algorithm",
          info: "HTTP/1.1 401 Unauthorized",
        },
      },
      outro: {
        title: "JWT Forgery Thwarted",
        subtitle: "Algorithm pinning closed the downgrade flaw",
        summary:
          "Pinning the verification algorithm on the server and rejecting unsigned tokens completely stops privilege escalation.",
        facts: [
          { label: "Control", value: "Algorithm Pinning (RS256)" },
          { label: "Outcome", value: "401 + SIEM Alert" },
        ],
      },
    },
  },
};
