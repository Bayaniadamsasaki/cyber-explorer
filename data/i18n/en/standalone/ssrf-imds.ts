import type { FullEnTranslation } from "../types";

export const SSRF_IMDS_EN: FullEnTranslation = {
  name: "SSRF → IMDS",
  subtitle: "Cloud metadata credential theft",
  overview: {
    fullName: "Server-Side Request Forgery to Cloud Instance Metadata",
    description:
      "When a web backend fetches a user-supplied URL without validating destination IP ranges, an attacker can abuse the server as a proxy to reach private or link-local endpoints—such as 169.254.169.254—to steal temporary IAM credentials.",
    facts: [
      { label: "Category", value: "Cloud / AppSec (OWASP A10)" },
      { label: "Weakness", value: "CWE-918 (SSRF)" },
      { label: "ATT&CK", value: "T1552.005 (Cloud Instance Metadata API)" },
      { label: "Target IP", value: "169.254.169.254 (Link-Local)" },
      { label: "Mitigation", value: "IMDSv2 + Egress IP Allowlist" },
    ],
  },
  mitigation: {
    title: "Enforce URL allowlist + block private CIDRs + require IMDSv2",
    vulnerableSnippet: `// Vulnerable: directly fetches any URL provided by the client
export async function fetchPreview(url: string) {
  const res = await fetch(url);
  return await res.text();
}`,
    secureSnippet: `// Secure: resolve DNS, reject RFC1918/link-local CIDRs, disable redirects
export async function fetchPreview(rawUrl: string) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("HTTPS required");
  await assertPublicHostNotLinkLocal(url.hostname); // block 169.254.0.0/16, 10.0.0.0/8, 127.0.0.0/8
  const res = await fetch(url, { redirect: "error" });
  return await res.text();
}`,
    explanation:
      "Validating the protocol and resolved DNS IP address immediately before opening the connection prevents DNS rebinding, while requiring AWS IMDSv2 session tokens (PUT /latest/api/token) protects the infrastructure layer.",
  },
  branches: {
    attack: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Path" },
        "web-server": { name: "Web App", address: "203.0.113.10" },
        "cloud-imds": { name: "Cloud IMDSv1", address: "169.254.169.254" },
      },
      steps: [
        {
          title: "Probe URL Preview Endpoint",
          summary: "Attacker discovers server-side URL fetch feature",
          detail:
            "The attacker discovers the /api/fetch-preview endpoint, which accepts a JSON url field and returns the server-fetched page contents to the user.",
          nodeStates: {
            attacker: "RECON",
          },
          facts: [
            { label: "Endpoint", value: "POST /api/fetch-preview" },
            { label: "Input", value: "JSON { url }" },
            { label: "Next", value: "Test link-local address" },
          ],
        },
        {
          title: "Inject Link-Local Metadata URL",
          summary: "Payload targets 169.254.169.254",
          detail:
            "Instead of an external site, the attacker supplies the link-local cloud metadata address 169.254.169.254 in the request body.",
          nodeStates: {
            attacker: "EXPLOIT",
            "web-server": "PROCESSING",
          },
          facts: [
            { label: "Payload", value: "169.254.169.254" },
            { label: "Trust Boundary", value: "Crosses into internal VPC network" },
          ],
        },
        {
          title: "Server Pivots to IMDSv1",
          summary: "Web App fetches metadata on the attacker's behalf",
          detail:
            "Because IMDSv1 only requires a plain HTTP GET from inside the instance and the application does not check CIDR ranges, the server retrieves IAM role credentials.",
          nodeStates: {
            "web-server": "PIVOT",
            "cloud-imds": "EXPOSED",
          },
          facts: [
            { label: "Authentication", value: "None (IMDSv1)" },
            { label: "Leaked Data", value: "AccessKeyId + Secret + Token" },
          ],
        },
        {
          title: "IAM Credential Exfiltration",
          summary: "Temporary role keys leak in the HTTP response",
          detail:
            "The vulnerable preview endpoint reflects the raw IMDS JSON back to the attacker, handing over temporary cloud credentials for lateral movement.",
          nodeStates: {
            attacker: "KEYS STOLEN",
            "web-server": "LEAKED",
          },
          facts: [
            { label: "Impact", value: "IAM Role Compromise" },
            { label: "Blast Radius", value: "S3 / Secrets / Internal APIs" },
          ],
        },
      ],
      events: {
        "ssrf-atk-1": {
          packetLabel: "POST /api/fetch-preview (probe)",
          info: 'POST /api/fetch-preview {"url":"https://example.com"}',
        },
        "ssrf-atk-2": {
          packetLabel: "SSRF Payload → 169.254.169.254",
          info: 'POST /api/fetch-preview {"url":"http://169.254.169.254/..."}',
          inspector: {
            seenOn: "Public Edge → Web App",
            highlights: [
              {
                label: "Link-Local SSRF Target",
                explanation:
                  "169.254.169.254 is unreachable from the internet, but directly accessible from inside cloud compute instances.",
              },
            ],
            decodedSections: [
              {
                title: "URL Parser Breakdown",
                entries: [
                  {
                    key: "Scheme",
                    value: "http:",
                    note: "Plaintext protocol allowed without restriction.",
                  },
                  {
                    key: "Host",
                    value: "169.254.169.254",
                    note: "Link-local IPv4 metadata address (RFC 3927).",
                  },
                  { key: "Path", value: "/latest/meta-data/iam/" },
                ],
              },
            ],
          },
        },
        "ssrf-atk-3": {
          packetLabel: "GET /latest/meta-data/iam/security-credentials/",
          info: "GET /latest/meta-data/iam/security-credentials/prod-role",
        },
        "ssrf-atk-4": {
          packetLabel: "200 OK (AccessKeyId + Token)",
          info: "200 OK { AccessKeyId, SecretAccessKey, Token }",
        },
        "ssrf-atk-5": {
          packetLabel: "200 OK (IAM Credentials Leaked)",
          info: "200 OK preview body contains temporary IAM credentials",
          inspector: {
            seenOn: "Web App → Attacker",
            decodedSections: [
              {
                title: "Compromised Asset Summary",
                entries: [
                  { key: "Credential Type", value: "Temporary STS Session" },
                  {
                    key: "Impact",
                    value: "Attacker can assume the EC2 IAM Role externally",
                  },
                ],
              },
            ],
          },
        },
      },
      outro: {
        title: "IAM Credentials Successfully Stolen",
        subtitle: "Unvalidated server fetch exposed VPC metadata",
        summary:
          "Because the application trusted the client URL and the host accepted IMDSv1 GET requests without a session token, external requests reached internal metadata directly. Switch to DEFEND mode above to see how IMDSv2 + CIDR filtering prevent this.",
        facts: [
          { label: "Root Cause", value: "No CIDR validation + IMDSv1" },
          { label: "Remediation Layers", value: "App Allowlist + Host IMDSv2" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        waf: { name: "Egress Guard", address: "203.0.113.5" },
        "web-server": { name: "Web App", address: "203.0.113.10" },
        "cloud-imds": { name: "Cloud IMDSv2", address: "169.254.169.254" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "Attacker Sends SSRF Payload",
          summary: "Same link-local URL is sent to the preview API",
          detail:
            "The attacker sends the identical 169.254.169.254 payload through the edge proxy toward the hardened Web App.",
          nodeStates: {
            attacker: "PAYLOAD",
            waf: "INSPECT",
          },
          facts: [
            { label: "Defense 1", value: "App-Level CIDR Block" },
            { label: "Defense 2", value: "IMDSv2 Token Required" },
          ],
        },
        {
          title: "App Blocks Link-Local CIDR",
          summary: "DNS/IP guard rejects 169.254.0.0/16 before fetching",
          detail:
            "Before opening an outbound socket, the backend inspects the DNS-resolved IP address, rejects RFC 3927 link-local, RFC 1918 private, and loopback ranges, and logs the event to SIEM.",
          nodeStates: {
            "web-server": "REJECTED",
            "cloud-imds": "IMDSv2 ONLY",
            siem: "ALERT",
          },
          facts: [
            { label: "HTTP Status", value: "403 Forbidden" },
            { label: "IMDSv2 Status", value: "401 without PUT token" },
          ],
        },
        {
          title: "Request Denied & SOC Alerted",
          summary: "Zero internal traffic reaches IMDS",
          detail:
            "The attacker receives a generic 403 response without leaking internal topology, while SIEM flags the SSRF attempt for SOC triage.",
          nodeStates: {
            attacker: "403 BLOCKED",
            "web-server": "SECURE",
          },
          facts: [
            { label: "Credential Leak", value: "None (0 bytes)" },
            { label: "Detection", value: "Real-time SIEM rule" },
          ],
        },
      ],
      events: {
        "ssrf-def-1": {
          packetLabel: "POST /api/fetch-preview (169.254.169.254)",
          info: 'POST /api/fetch-preview {"url":"http://169.254.169.254/..."}',
        },
        "ssrf-def-2": {
          packetLabel: "SIEM Alert: SSRF_LINK_LOCAL_BLOCKED",
          info: "BLOCKED SSRF target 169.254.169.254 (RFC3927)",
          inspector: {
            telemetry: {
              sensor: "App Egress Guard + IMDSv2",
              ruleName: "Block Non-Public & Link-Local Egress Targets",
              matchedInput: "http://169.254.169.254/latest/meta-data/iam/",
              explanation:
                "The egress guard detected the 169.254.0.0/16 link-local range and aborted the outbound connection. Even if bypassed, IMDSv2 still rejects GET requests without an X-aws-ec2-metadata-token header.",
              mitigationHint: "Enable HttpTokens=required and HopLimit=1 on cloud instances.",
            },
          },
        },
        "ssrf-def-3": {
          packetLabel: "403 Forbidden (Target disallowed)",
          info: "HTTP/1.1 403 Forbidden (Target URL not permitted)",
        },
      },
      outro: {
        title: "SSRF Prevented in Depth",
        subtitle: "Defense-in-depth stops application pivot & metadata access",
        summary:
          "Combining outbound IP validation in application code with mandatory IMDSv2 tokens at the cloud layer prevents metadata theft even if one layer is misconfigured.",
        facts: [
          { label: "Layer 7 Fix", value: "CIDR & Scheme Allowlist" },
          { label: "Infra Fix", value: "IMDSv2 (HttpTokens=required)" },
        ],
      },
    },
  },
};
