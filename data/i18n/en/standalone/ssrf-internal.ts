import type { FullEnTranslation } from "../types";

export const SSRF_INTERNAL_EN: FullEnTranslation = {
  name: "Internal SSRF",
  subtitle: "Pivot to internal APIs & port scan via webhook",
  overview: {
    fullName: "Server-Side Request Forgery to Internal Services & Admin API",
    description:
      "Features like webhook testers, PDF converters, or link importers often fetch user-supplied URLs from the server. Without private IP blocking (RFC 1918/loopback) and service-to-service authentication, attackers can scan internal ports and reach private Admin APIs behind the firewall.",
    facts: [
      { label: "Category", value: "Web / AppSec (OWASP A10)" },
      { label: "Weakness", value: "CWE-918 (SSRF Internal Pivot)" },
      { label: "ATT&CK", value: "T1190 (Exploit Public-Facing App)" },
      { label: "Target", value: "RFC 1918 (10.0.0.0/8) & 127.0.0.1" },
      { label: "Mitigation", value: "Domain Allowlist + Private IP Block + mTLS" },
    ],
  },
  mitigation: {
    title: "Validate DNS + block RFC 1918/loopback CIDRs + enforce internal mTLS",
    vulnerableSnippet: `// Vulnerable: directly fetches webhook URL from user input
export async function testWebhook(webhookUrl: string) {
  const res = await fetch(webhookUrl, { method: "POST" });
  return await res.text();
}`,
    secureSnippet: `// Secure: resolve DNS, reject private/loopback IPs, and allow public HTTPS only
export async function testWebhook(rawUrl: string) {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:") throw new Error("HTTPS required");
  const ips = await dns.lookup(url.hostname, { all: true });
  if (ips.some((entry) => isPrivateOrLoopbackIp(entry.address))) {
    throw new Error("Internal IP target forbidden");
  }
  return await fetch(url, { method: "POST", redirect: "error" });
}`,
    explanation:
      "Checking DNS resolution results right before connecting blocks access to 127.0.0.1, 10.0.0.0/8, 172.16.0.0/12, and 192.168.0.0/16 while defeating DNS rebinding; inside the internal network, admin APIs must also enforce mTLS or service tokens.",
  },
  branches: {
    attack: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        internet: { name: "Internet", address: "Public Path" },
        "web-server": { name: "Webhook API", address: "203.0.113.10" },
        "app-server": { name: "Internal Admin API", address: "10.0.10.20:8080" },
        database: { name: "Internal DB", address: "10.0.20.30" },
      },
      steps: [
        {
          title: "Send Internal URL to Webhook Endpoint",
          summary: "Attacker injects private VPC address 10.0.10.20:8080",
          detail:
            "Instead of an external webhook domain, the attacker points the webhookUrl field to internal private IP 10.0.10.20:8080/admin/export to probe services behind the firewall.",
          nodeStates: {
            attacker: "SSRF PROBE",
          },
          facts: [
            { label: "Endpoint", value: "POST /api/webhooks/test" },
            { label: "Internal Target", value: "http://10.0.10.20:8080/admin/export" },
          ],
        },
        {
          title: "Webhook API Pivots Internally",
          summary: "Server forwards the request across the VPC boundary",
          detail:
            "Because the Webhook API does not validate RFC 1918 IP ranges and shares the VPC subnet with the Admin API, the server opens a direct connection to internal port 8080.",
          nodeStates: {
            "web-server": "PIVOT",
            "app-server": "NO AUTH",
          },
          facts: [
            { label: "Trust Boundary", value: "Perimeter firewall bypassed" },
            { label: "Admin API Flaw", value: "Implicitly trusts internal subnet traffic" },
          ],
        },
        {
          title: "Admin API Queries Sensitive DB Data",
          summary: "Endpoint /admin/export extracts the user directory",
          detail:
            "Assuming the request came from a trusted service, the Internal Admin API immediately queries the internal database and returns account records.",
          nodeStates: {
            "app-server": "ACCESSED",
            database: "READ",
          },
          facts: [
            { label: "Query", value: "Export users & API keys" },
            { label: "Authentication", value: "None (implicit trust)" },
          ],
        },
        {
          title: "Internal Response Leaks to Attacker",
          summary: "Admin API output is reflected via webhook test response",
          detail:
            "The webhook test endpoint reflects the internal service response body back to the client, leaking user records and private network topology.",
          nodeStates: {
            attacker: "DATA LEAKED",
            "web-server": "LEAKED",
          },
          facts: [
            { label: "Impact", value: "Data breach + network mapping" },
            { label: "Follow-on Risk", value: "Exploit other internal services" },
          ],
        },
      ],
      events: {
        "ssrf-int-atk-1": {
          packetLabel: "POST /webhooks/test → 10.0.10.20:8080",
          info: 'POST /api/webhooks/test {"webhookUrl":"http://10.0.10.20:8080/admin/export"}',
          inspector: {
            seenOn: "Attacker → Webhook API",
            highlights: [
              {
                label: "Private Subnet SSRF Target",
                explanation:
                  "10.0.10.20:8080 is an RFC 1918 private address reachable only from inside the server's internal network.",
              },
            ],
            decodedSections: [
              {
                title: "Target URL Analysis",
                entries: [
                  { key: "Scheme", value: "http:" },
                  { key: "Private IP", value: "10.0.10.20 (RFC 1918)" },
                  { key: "Port", value: "8080 (Admin API)" },
                ],
              },
            ],
          },
        },
        "ssrf-int-atk-2": {
          packetLabel: "POST /admin/export (VPC Pivot)",
          info: "POST http://10.0.10.20:8080/admin/export",
        },
        "ssrf-int-atk-3": {
          packetLabel: "SELECT id, email, api_token FROM users",
          info: "Query exporting admin accounts & API tokens",
        },
        "ssrf-int-atk-4": {
          packetLabel: "Rows: admin@corp + api_key_...",
          info: "250 rows of admin credentials returned",
        },
        "ssrf-int-atk-5": {
          packetLabel: "200 OK (Internal Admin Data Leaked)",
          info: "200 OK internal Admin API response preview sent to client",
          inspector: {
            seenOn: "Webhook API → Attacker",
            decodedSections: [
              {
                title: "Internal Pivot Impact",
                entries: [
                  { key: "Breached Service", value: "Admin API 10.0.10.20:8080" },
                  { key: "Leaked Data", value: "Superadmin roster & API keys" },
                ],
              },
            ],
          },
        },
      },
      outro: {
        title: "Internal Network Pivoted via SSRF",
        subtitle: "Unrestricted URL input + internal implicit trust exposed the Admin API",
        summary:
          "The attacker used the public server as a proxy to reach a private Admin API intended to be isolated behind the firewall. Enable DEFEND mode to see layered mitigation.",
        facts: [
          { label: "Root Cause", value: "No CIDR filter + no internal mTLS" },
          { label: "Remediation Layers", value: "DNS Allowlist + Zero Trust mTLS" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        waf: { name: "WAF & Egress Guard", address: "203.0.113.5" },
        "web-server": { name: "Webhook API (Hardened)", address: "203.0.113.10" },
        "app-server": { name: "Admin API (mTLS)", address: "10.0.10.20:8080" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "Attacker Sends Private URL to Webhook",
          summary: "Payload 10.0.10.20:8080 passes the edge WAF",
          detail:
            "The attacker submits the same internal address to /api/webhooks/test, which is now protected by egress validation and CIDR filtering.",
          nodeStates: {
            attacker: "SSRF PROBE",
            waf: "INSPECT",
          },
          facts: [
            { label: "Defense 1", value: "Block RFC 1918 & Loopback" },
            { label: "Defense 2", value: "Admin API requires mTLS" },
          ],
        },
        {
          title: "Egress Guard Rejects RFC 1918 CIDR",
          summary: "Connection to 10.0.0.0/8 aborted & alert sent to SIEM",
          detail:
            "Before opening a socket, the URL parser & DNS guard detect that 10.0.10.20 falls inside RFC 1918 private space, abort the request, and log the incident to SIEM.",
          nodeStates: {
            "web-server": "CIDR BLOCKED",
            "app-server": "PROTECTED",
            siem: "ALERT",
          },
          facts: [
            { label: "HTTP Status", value: "403 Forbidden" },
            { label: "Zero Trust Policy", value: "Admin API rejects non-mTLS" },
          ],
        },
        {
          title: "Pivot Thwarted & SOC Alerted",
          summary: "Zero internal packets reach the Admin API",
          detail:
            "The attacker receives only a generic 403 response without probing open ports or internal services, while the SOC receives SSRF telemetry.",
          nodeStates: {
            attacker: "403 BLOCKED",
            "web-server": "SECURE",
          },
          facts: [
            { label: "Data Leaked", value: "0 bytes" },
            { label: "Service Status", value: "Admin API remains isolated" },
          ],
        },
      ],
      events: {
        "ssrf-int-def-1": {
          packetLabel: "POST /webhooks/test (10.0.10.20:8080)",
          info: 'POST /api/webhooks/test {"webhookUrl":"http://10.0.10.20:8080/..."}',
        },
        "ssrf-int-def-2": {
          packetLabel: "SIEM Alert: SSRF_RFC1918_BLOCKED",
          info: "BLOCKED private SSRF target 10.0.10.20:8080 (RFC1918)",
          inspector: {
            telemetry: {
              sensor: "Webhook Egress Guard + Zero Trust",
              ruleName: "Block RFC 1918, Loopback & Non-HTTPS Egress Targets",
              matchedInput: "http://10.0.10.20:8080/admin/export",
              explanation:
                "The egress guard rejects 10.0.0.0/8 private addresses and plaintext HTTP before opening a socket, while the internal Admin API enforces mTLS client certificates.",
              mitigationHint:
                "Route all outbound webhook traffic through a dedicated egress proxy (Smokescreen/Envoy).",
            },
          },
        },
        "ssrf-int-def-3": {
          packetLabel: "403 Forbidden (Internal URL rejected)",
          info: "HTTP/1.1 403 Forbidden (Private network targets forbidden)",
        },
      },
      outro: {
        title: "Internal SSRF Prevented",
        subtitle: "CIDR + DNS validation + Zero Trust mTLS stopped the VPC pivot",
        summary:
          "Combining egress scheme/CIDR restrictions with mTLS authentication on the Admin API ensures the public server cannot be abused to scan or breach private services.",
        facts: [
          { label: "Egress Filter", value: "HTTPS Allowlist + RFC 1918 Block" },
          { label: "Internal Network", value: "Zero Trust mTLS" },
        ],
      },
    },
  },
};
