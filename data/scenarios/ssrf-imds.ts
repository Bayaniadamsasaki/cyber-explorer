import type { ScenarioDefinition } from "@/types/scenario";

const SSRF_RAW_HEAD =
  "POST /api/fetch-preview HTTP/1.1\nHost: app.example.com\nContent-Type: application/json\nUser-Agent: Mozilla/5.0\nContent-Length: 58";
const SSRF_RAW_BODY = '{"url":"http://169.254.169.254/latest/meta-data/iam/"}';
const SSRF_TARGET_TOKEN = "http://169.254.169.254/latest/meta-data/iam/";
const SSRF_START = SSRF_RAW_BODY.indexOf(SSRF_TARGET_TOKEN);

export const ssrfImdsScenario: ScenarioDefinition = {
  id: "ssrf-imds",
  name: "SSRF → IMDS",
  subtitle: "Cloud metadata credential theft",
  category: "cloud",
  severity: "critical",
  primaryPhase: 4,
  tags: ["OWASP A10", "CWE-918", "MITRE T1552.005"],
  overview: {
    fullName: "Server-Side Request Forgery to Cloud Instance Metadata",
    description:
      "When a web backend fetches a user-supplied URL without validating destination IP ranges, an attacker can pivot through the server into private loopback or link-local endpoints—such as 169.254.169.254—to steal temporary cloud IAM credentials.",
    facts: [
      { label: "Category", value: "Cloud / AppSec (OWASP A10)" },
      { label: "Weakness", value: "CWE-918 (SSRF)" },
      { label: "ATT&CK", value: "T1552.005 (Cloud Instance Metadata API)" },
      { label: "Target IP", value: "169.254.169.254 (Link-Local)" },
      { label: "Mitigation", value: "IMDSv2 + Egress IP Allowlist" },
    ],
  },
  legend: [
    { tone: "blue", label: "Normal / Recon" },
    { tone: "amber", label: "Suspicious Pivot" },
    { tone: "red", label: "Exploit / Exfil" },
    { tone: "green", label: "Blocked / Secure" },
    { tone: "violet", label: "Telemetry / Alert" },
  ],
  mitigation: {
    title: "Enforce URL allowlist + private CIDR rejection + IMDSv2",
    language: "typescript",
    vulnerableSnippet: `// Vulnerable: fetches any URL supplied by client
export async function fetchPreview(url: string) {
  const res = await fetch(url);
  return await res.text();
}`,
    secureSnippet: `// Secure: resolve DNS, block RFC1918/link-local CIDRs, disable redirects
export async function fetchPreview(rawUrl: string) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("HTTPS required");
  await assertPublicHostNotLinkLocal(url.hostname); // blocks 169.254.0.0/16, 10.0.0.0/8, 127.0.0.0/8
  const res = await fetch(url, { redirect: "error" });
  return await res.text();
}`,
    explanation:
      "Validate both the scheme and the resolved IP address right before connecting (to stop DNS rebinding), and require AWS IMDSv2 session tokens (PUT /latest/api/token) at the infrastructure layer.",
  },
  branches: {
    attack: {
      nodes: ["attacker", "internet", "web-server", "cloud-imds"],
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Transit" },
        "web-server": { name: "Web App", address: "203.0.113.10" },
        "cloud-imds": { name: "Cloud IMDSv1", address: "169.254.169.254" },
      },
      latency: {
        "attacker-internet": 0.015,
        "internet-web-server": 0.02,
        "web-server-cloud-imds": 0.002,
      },
      steps: [
        {
          index: 0,
          title: "Probe URL Preview Endpoint",
          summary: "Attacker spots a server-side URL fetcher",
          detail:
            "The attacker discovers /api/fetch-preview, which accepts a JSON url field and returns the fetched response back to the user.",
          killChainPhase: 1,
          focusNodes: ["attacker", "web-server"],
          nodeStates: {
            attacker: { badge: "PROBE", tone: "attacker" },
          },
          facts: [
            { label: "Endpoint", value: "POST /api/fetch-preview" },
            { label: "Input", value: "JSON { url }" },
            { label: "Next", value: "Test link-local target" },
          ],
        },
        {
          index: 1,
          title: "Inject Link-Local Metadata URL",
          summary: "Payload targets 169.254.169.254",
          detail:
            "Instead of an external website, the attacker supplies the link-local cloud metadata address 169.254.169.254 inside the request body.",
          killChainPhase: 3,
          focusNodes: ["attacker", "internet", "web-server"],
          nodeStates: {
            attacker: { badge: "EXPLOIT", tone: "attacker" },
            "web-server": { badge: "PARSING", tone: "target" },
          },
          facts: [
            { label: "Payload", value: "169.254.169.254" },
            { label: "Trust Boundary", value: "Crossed into VPC host" },
          ],
        },
        {
          index: 2,
          title: "Server Pivots to IMDSv1",
          summary: "Web App queries metadata on attacker's behalf",
          detail:
            "Because IMDSv1 requires only a plain HTTP GET from inside the instance and the app performs no CIDR check, the server fetches the IAM role credentials.",
          killChainPhase: 4,
          focusNodes: ["web-server", "cloud-imds"],
          nodeStates: {
            "web-server": { badge: "PIVOT", tone: "compromised" },
            "cloud-imds": { badge: "EXPOSED", tone: "compromised" },
          },
          facts: [
            { label: "Auth Required", value: "None (IMDSv1)" },
            { label: "Exposure", value: "AccessKeyId + Secret + Token" },
          ],
        },
        {
          index: 3,
          title: "Exfiltrate IAM Credentials",
          summary: "Temporary role keys leak in HTTP response",
          detail:
            "The vulnerable preview endpoint reflects the raw IMDS JSON back to the attacker, yielding temporary cloud credentials for lateral movement.",
          killChainPhase: 7,
          focusNodes: ["attacker", "web-server", "cloud-imds"],
          nodeStates: {
            attacker: { badge: "OWNED KEYS", tone: "attacker" },
            "web-server": { badge: "LEAKED", tone: "compromised" },
          },
          facts: [
            { label: "Impact", value: "IAM Role Compromise" },
            { label: "Blast Radius", value: "S3 / Secrets / Internal APIs" },
          ],
        },
      ],
      events: [
        {
          id: "ssrf-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          to: "web-server",
          tone: "blue",
          packetLabel: "POST /api/fetch-preview (probe)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: 'POST /api/fetch-preview {"url":"https://example.com"}',
            sizeLabel: "312 B",
            status: "normal",
          },
        },
        {
          id: "ssrf-atk-2",
          stepIndex: 1,
          type: "packet",
          from: "attacker",
          to: "web-server",
          tone: "amber",
          packetLabel: "SSRF Payload → 169.254.169.254",
          row: {
            no: 2,
            timeSec: 0.042,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: 'POST /api/fetch-preview {"url":"http://169.254.169.254/..."}',
            sizeLabel: "338 B",
            status: "suspicious",
          },
          inspector: {
            kind: "http",
            seenOn: "Public edge → Web App",
            direction: "request",
            rawHead: SSRF_RAW_HEAD,
            rawBody: SSRF_RAW_BODY,
            highlights: [
              {
                start: SSRF_RAW_HEAD.length + 2 + SSRF_START,
                end: SSRF_RAW_HEAD.length + 2 + SSRF_START + SSRF_TARGET_TOKEN.length,
                label: "Link-Local SSRF Target",
                tone: "danger",
                explanation:
                  "169.254.169.254 is non-routable from the internet, but reachable directly from inside cloud compute instances.",
              },
            ],
            decodedSections: [
              {
                title: "URL Parser Breakdown",
                entries: [
                  { key: "Scheme", value: "http:", tone: "amber", note: "Plaintext scheme allowed without restriction." },
                  { key: "Host", value: "169.254.169.254", tone: "red", note: "Link-local metadata IPv4 (RFC 3927)." },
                  { key: "Path", value: "/latest/meta-data/iam/", tone: "red" },
                ],
              },
            ],
          },
        },
        {
          id: "ssrf-atk-3",
          stepIndex: 2,
          type: "packet",
          from: "web-server",
          to: "cloud-imds",
          tone: "red",
          packetLabel: "GET /latest/meta-data/iam/security-credentials/",
          row: {
            no: 3,
            timeSec: 0.046,
            source: "203.0.113.10",
            destination: "169.254.169.254",
            protocol: "HTTP",
            info: "GET /latest/meta-data/iam/security-credentials/prod-role",
            sizeLabel: "184 B",
            status: "exploit",
          },
        },
        {
          id: "ssrf-atk-4",
          stepIndex: 2,
          type: "packet",
          from: "cloud-imds",
          to: "web-server",
          tone: "red",
          packetLabel: "200 OK (AccessKeyId + Token)",
          quick: true,
          row: {
            no: 4,
            timeSec: 0.048,
            source: "169.254.169.254",
            destination: "203.0.113.10",
            protocol: "HTTP",
            info: "200 OK { AccessKeyId, SecretAccessKey, Token }",
            sizeLabel: "1.4 KB",
            status: "exploit",
          },
        },
        {
          id: "ssrf-atk-5",
          stepIndex: 3,
          type: "packet",
          from: "web-server",
          to: "attacker",
          tone: "red",
          packetLabel: "200 OK (Leaked IAM Creds)",
          row: {
            no: 5,
            timeSec: 0.088,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "200 OK preview body contains temporary IAM credentials",
            sizeLabel: "1.6 KB",
            status: "exploit",
          },
          inspector: {
            kind: "http",
            seenOn: "Web App → Attacker",
            direction: "response",
            rawHead: "HTTP/1.1 200 OK\nContent-Type: application/json",
            rawBody:
              '{\n  "Code": "Success",\n  "AccessKeyId": "ASIAEXAMPLEKEYID1234",\n  "SecretAccessKey": "example-redacted-secret",\n  "Token": "IQoJb3JpZ2luX2V4YW1wbGU..."\n}',
            highlights: [],
            decodedSections: [
              {
                title: "Compromised Asset Summary",
                entries: [
                  { key: "Credential Type", value: "STS Temporary Session", tone: "red" },
                  { key: "Impact", value: "Attacker can assume EC2 IAM Role externally", tone: "red" },
                ],
              },
            ],
          },
        },
      ],
      outro: {
        title: "IAM Credentials Compromised",
        subtitle: "Unvalidated server fetch exposed VPC metadata",
        summary:
          "Because the app trusted client URLs and the host accepted IMDSv1 GET requests without a session token, an external request pivoted straight into internal metadata. Toggle DEFEND above to see how IMDSv2 + CIDR filtering stops this.",
        facts: [
          { label: "Root Cause", value: "No CIDR validation + IMDSv1" },
          { label: "Fix Layer", value: "App Allowlist + Host IMDSv2" },
        ],
      },
    },
    defend: {
      nodes: ["attacker", "waf", "web-server", "cloud-imds", "siem"],
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        waf: { name: "Egress Guard", address: "203.0.113.5" },
        "web-server": { name: "Web App", address: "203.0.113.10" },
        "cloud-imds": { name: "Cloud IMDSv2", address: "169.254.169.254" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-waf": 0.018,
        "waf-web-server": 0.004,
        "web-server-cloud-imds": 0.002,
        "web-server-siem": 0.005,
      },
      steps: [
        {
          index: 0,
          title: "Attacker Sends SSRF Payload",
          summary: "Same link-local URL submitted to preview API",
          detail:
            "The attacker sends the identical 169.254.169.254 payload through the edge proxy toward the hardened Web App.",
          killChainPhase: 3,
          focusNodes: ["attacker", "waf", "web-server"],
          nodeStates: {
            attacker: { badge: "PAYLOAD", tone: "attacker" },
            waf: { badge: "INSPECT", tone: "defense" },
          },
          facts: [
            { label: "Defense 1", value: "App CIDR Blocklist" },
            { label: "Defense 2", value: "IMDSv2 Token Enforcement" },
          ],
        },
        {
          index: 1,
          title: "App Blocks Link-Local CIDR",
          summary: "DNS/IP guard rejects 169.254.0.0/16 before fetch",
          detail:
            "Before opening any socket, the backend resolves the host and rejects RFC 3927 link-local, RFC 1918 private, and loopback addresses, logging a security event to SIEM.",
          killChainPhase: 4,
          focusNodes: ["web-server", "siem", "cloud-imds"],
          nodeStates: {
            "web-server": { badge: "DENIED", tone: "defense" },
            "cloud-imds": { badge: "IMDSv2 ONLY", tone: "defense" },
            siem: { badge: "ALERT", tone: "defense" },
          },
          facts: [
            { label: "HTTP Status", value: "403 Forbidden" },
            { label: "IMDSv2 Status", value: "401 if PUT token missing" },
          ],
        },
        {
          index: 2,
          title: "Request Rejected & SOC Alerted",
          summary: "Zero internal traffic reaches IMDS",
          detail:
            "Attacker receives a generic 403 error without leaking internal topology, while SIEM flags the SSRF attempt for SOC triage.",
          killChainPhase: 7,
          focusNodes: ["attacker", "waf", "web-server", "siem"],
          nodeStates: {
            attacker: { badge: "403 BLOCKED", tone: "neutral" },
            "web-server": { badge: "SAFE", tone: "defense" },
          },
          facts: [
            { label: "Credential Leak", value: "None (0 bytes)" },
            { label: "Detection", value: "Real-time SIEM rule" },
          ],
        },
      ],
      events: [
        {
          id: "ssrf-def-1",
          stepIndex: 0,
          type: "packet",
          from: "attacker",
          to: "web-server",
          tone: "amber",
          packetLabel: "POST /api/fetch-preview (169.254.169.254)",
          row: {
            no: 1,
            timeSec: 0.0,
            source: "198.51.100.44",
            destination: "203.0.113.10",
            protocol: "HTTPS",
            info: 'POST /api/fetch-preview {"url":"http://169.254.169.254/..."}',
            sizeLabel: "338 B",
            status: "suspicious",
          },
        },
        {
          id: "ssrf-def-2",
          stepIndex: 1,
          type: "alert",
          from: "web-server",
          to: "siem",
          tone: "violet",
          packetLabel: "SIEM Alert: SSRF_LINK_LOCAL_BLOCKED",
          row: {
            no: 2,
            timeSec: 0.024,
            source: "203.0.113.10",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "BLOCKED SSRF target 169.254.169.254 (RFC3927)",
            sizeLabel: "256 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "App Egress Guard + IMDSv2",
            action: "BLOCK",
            severity: "high",
            ruleId: "APPSEC-SSRF-002",
            ruleName: "Block Non-Public & Link-Local Egress Targets",
            matchedInput: "http://169.254.169.254/latest/meta-data/iam/",
            explanation:
              "Egress guard matched link-local range 169.254.0.0/16 and aborted outbound socket creation. Even if bypassed, IMDSv2 rejects GET requests lacking X-aws-ec2-metadata-token.",
            mitigationHint: "Keep HttpTokens=required and HopLimit=1 on cloud instances.",
          },
        },
        {
          id: "ssrf-def-3",
          stepIndex: 2,
          type: "block",
          from: "web-server",
          to: "attacker",
          tone: "green",
          packetLabel: "403 Forbidden (Target not allowed)",
          row: {
            no: 3,
            timeSec: 0.042,
            source: "203.0.113.10",
            destination: "198.51.100.44",
            protocol: "HTTPS",
            info: "HTTP/1.1 403 Forbidden (Disallowed URL target)",
            sizeLabel: "192 B",
            status: "blocked",
          },
        },
      ],
      outro: {
        title: "SSRF Mitigated in Depth",
        subtitle: "Defense-in-depth stopped both app pivot and metadata access",
        summary:
          "Combining strict outbound IP validation in application code with IMDSv2 token enforcement at the cloud layer prevents metadata theft even if one layer is misconfigured.",
        facts: [
          { label: "Layer 7 Fix", value: "CIDR & Scheme Allowlist" },
          { label: "Infra Fix", value: "IMDSv2 (HttpTokens=required)" },
        ],
      },
    },
  },
};
