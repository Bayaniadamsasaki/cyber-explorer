import type { FullEnTranslation } from "../types";

export const DNS_POISONING_EN: FullEnTranslation = {
  subtitle: "Hijacking domain resolution to a rogue IP",
  overview: {
    fullName: "DNS Cache Poisoning & DNSSEC Protection",
    description:
      "Classic DNS runs over UDP without cryptographic signatures. If an attacker races the authoritative DNS server by guessing the Transaction ID, the resolver caches the spoofed IP for all clients.",
    facts: [
      { label: "Category", value: "Network Security (DNS)" },
      { label: "Weakness", value: "CWE-350 (Reliance on Reverse/DNS)" },
      { label: "Protocol", value: "UDP Port 53 (Plaintext)" },
      { label: "Mitigation", value: "DNSSEC + DNS over HTTPS (DoH)" },
    ],
  },
  mitigation: {
    title: "Enable DNSSEC validation + encrypted DNS over HTTPS/TLS transport",
    vulnerableSnippet: `# Standard resolver: accepts UDP/53 answers without RRSIG validation
dnssec-validation: no`,
    secureSnippet: `# Protected resolver: enforce RRSIG cryptographic signature verification
dnssec-validation: auto
use-caps-for-id: yes
upstream-protocol: doh # DNS over HTTPS (port 443)`,
    explanation:
      "DNSSEC cryptographically signs every DNS record (RRSIG), ensuring forged attacker replies are automatically rejected when the signature fails to verify.",
  },
  branches: {
    attack: {
      nodeLabels: {
        "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
        dns: { name: "DNS Resolver", address: "198.51.100.53" },
        attacker: { name: "Attacker", address: "198.51.100.44" },
        "c2-server": { name: "Phishing Server", address: "198.51.100.99" },
      },
      steps: [
        {
          title: "Victim Queries Bank IP",
          summary: "Resolver sends unauthenticated UDP query",
          detail:
            "The victim's browser queries the local DNS Resolver for the IP address of bank.example.com.",
          nodeStates: {
            dns: "WAITING",
          },
          facts: [
            { label: "Domain", value: "bank.example.com" },
            { label: "Transport", value: "UDP/53 Plaintext" },
          ],
        },
        {
          title: "Attacker Races DNS Reply",
          summary: "Forged answer pointing to 198.51.100.99 enters cache",
          detail:
            "The attacker floods the resolver with forged DNS replies before the authoritative server responds. The resolver caches the Phishing Server IP for the TTL duration.",
          nodeStates: {
            attacker: "RACE WIN",
            dns: "POISONED",
          },
          facts: [
            { label: "Spoofed IP", value: "198.51.100.99" },
            { label: "Cache Status", value: "Poisoned (TTL 86400s)" },
          ],
        },
        {
          title: "Victim Connects to Phishing Server",
          summary: "Correct domain name, traffic routed to rogue server",
          detail:
            "The resolver returns the spoofed IP to the victim, routing the victim's traffic straight to the attacker's phishing server.",
          nodeStates: {
            "c2-server": "HIJACKED",
          },
          facts: [
            { label: "Impact", value: "Total traffic redirection" },
            { label: "Victims", value: "All clients using this resolver" },
          ],
        },
      ],
      events: {
        "dns-atk-1": {
          packetLabel: "DNS Query A bank.example.com",
          info: "Standard query A bank.example.com",
          inspector: {
            seenOn: "Client → DNS Resolver",
          },
        },
        "dns-atk-2": {
          packetLabel: "Spoofed DNS: A → 198.51.100.99",
          info: "Forged response A bank.example.com → 198.51.100.99",
          inspector: {
            seenOn: "Attacker → DNS Resolver (Race Condition)",
          },
        },
        "dns-atk-3": {
          packetLabel: "Cached Answer: 198.51.100.99",
          info: "Resolver returns spoofed IP from cache",
        },
        "dns-atk-4": {
          packetLabel: "Victim Connection → Phishing Server",
          info: "Victim browser connects to rogue server",
        },
      },
      outro: {
        title: "DNS Resolution Hijacked",
        subtitle: "Resolver accepted UDP reply without proof of authenticity",
        summary:
          "Without DNSSEC, a resolver only matches the port and 16-bit Transaction ID, which can be guessed via packet flooding.",
        facts: [
          { label: "Root Cause", value: "Unauthenticated UDP DNS" },
          { label: "Fix", value: "RRSIG Validation (DNSSEC) + DoH" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Attacker", address: "198.51.100.44" },
        dns: { name: "DNSSEC Resolver", address: "198.51.100.53" },
        "victim-browser": { name: "Victim Browser", address: "192.0.2.15" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "DNSSEC Rejects Forged Answer",
          summary: "Invalid RRSIG signature keeps cache clean",
          detail:
            "The DNSSEC resolver verifies the RRSIG digital signature against the zone's public key. Forged answers lacking a valid RRSIG are dropped immediately and logged to SIEM.",
          nodeStates: {
            dns: "BOGUS DROP",
            siem: "DNSSEC FAIL",
          },
          facts: [
            { label: "Validation", value: "RRSIG Failed (BOGUS)" },
            { label: "Resolver Cache", value: "Remains protected" },
          ],
        },
      ],
      events: {
        "dns-def-1": {
          packetLabel: "Forged Reply Rejected (Invalid RRSIG)",
          info: "Spoofed answer rejected due to missing valid RRSIG signature",
        },
        "dns-def-2": {
          packetLabel: "Alert DNSSEC_VALIDATION_BOGUS",
          info: "DNS spoofing attempt on bank.example.com thwarted",
          inspector: {
            telemetry: {
              sensor: "Unbound DNSSEC Validator",
              ruleName: "Reject DNS Records Without Valid RRSIG",
              matchedInput: "bank.example.com A 198.51.100.99 (no RRSIG)",
              explanation:
                "Every DNS answer in a DNSSEC-signed zone must pass chain-of-trust verification from the root DNSKEY.",
            },
          },
        },
      },
      outro: {
        title: "DNS Poisoning Thwarted by DNSSEC",
        subtitle: "Domain resolution integrity cryptographically preserved",
        summary:
          "Even if an attacker wins the UDP race, the resolver will never cache an IP lacking a valid RRSIG signature.",
        facts: [
          { label: "Control", value: "DNSSEC (RRSIG + DNSKEY)" },
          { label: "Secure Transport", value: "DNS over HTTPS (DoH)" },
        ],
      },
    },
  },
};
