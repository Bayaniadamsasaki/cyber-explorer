import type { CompactEnTranslation } from "../types";

export const DEFENSE_PACK_EN_3: Record<string, CompactEnTranslation> = {
  "canary-token-trap": {
    name: "Canary Token Trap",
    subtitle: "Trap secret thieves using decoy API keys",
    fullName: "Honey Credential / Canary Token Intrusion Detection",
    description:
      "An attacker hunts for .env files or credential tables to steal cloud/database API keys. Blue Team plants Canary Tokens (monitored fake credentials) so their first use immediately alerts the SOC.",
    targetLabel: "Config Files & Honey Credential",
    mitigationSummary: "Canary API Key + Auto-Revoke Session",
    nodeNames: {
      attacker: { name: "Intruder" },
      internet: { address: "Public Network" },
    },
    attackFlow: {
      step1Title: "Intruder Attempts to Use Stolen Credentials",
      step1Summary: "AKIA_HONEY_CANARY token tested against API endpoint",
      step1Detail:
        "After exfiltrating a decoy config file, the intruder tests the API key unaware that it is a Canary Token.",
      step1Badge: "TEST TOKEN",
      step2Title: "Intruder Assumes Key Is Valid (No Early Detection)",
      step2Summary: "Without canaries, intruders freely test many keys",
      step2Detail:
        "If an organization lacks canary traps, credential theft often goes unnoticed for weeks until a major breach.",
      step2Badge: "SILENT STEAL",
      packet1Label: "GET /v1/whoami (Bearer AKIA_CANARY_99)",
      packet1Info: "Attacker tests stolen credentials against the API",
      packet2Label: "200 Decoy / Delay (No Active Alarm)",
      packet2Info: "Real keys risk abuse when unmonitored",
      outroTitle: "Undetected Credential Theft Risk",
      outroSubtitle: "Without canary traps, intruders operate unseen",
      outroSummary:
        "Plant Canary Tokens in decoy files or DB rows so first use fires a high-confidence SOC alert.",
    },
    defendFlow: {
      stepTitle: "Canary Token Triggered → High-Fidelity SOC Alert",
      stepSummary: "Decoy key triggers IP tracking & automatic access revocation",
      stepDetail:
        "As soon as AKIA_CANARY_99 is used, the Canary Gateway logs the IP and User-Agent, fires a critical SIEM alert, and blocks the attacker's session.",
      guardBadge: "CANARY HIT",
      ruleName: "Honey Credential Used — Trigger High-Confidence SOC Alert",
      sensor: "Canary Token Gateway + SIEM",
      matchedInput: "Authorization: Bearer AKIA_CANARY_99 from 198.51.100.44",
      explanation:
        "Since legitimate employees and systems never use Canary Tokens, every hit yields ~100% intrusion detection accuracy.",
      mitigationHint:
        "Place distinct Canary Tokens per server/repo to pinpoint the exact leak source.",
      blockPacketLabel: "403 Token Trap Triggered + IP Blocked",
      blockInfo: "SIEM receives real-time alert & blocks attacker IP",
      outroTitle: "Intruder Detected Instantly by Canary",
      outroSubtitle: "Early credential theft detection with zero false positives",
      outroSummary:
        "Canary Tokens slash breach detection time from months to seconds.",
    },
    mitigation: {
      title: "Monitor honey credential usage to trigger instant alerts & blocks",
      vulnerableSnippet: `// Without a canary trap: decoy keys only return a standard 401`,
      explanation:
        "Canary keys act as tripwires that immediately report credential abuse attempts.",
    },
  },

  "dns-sinkholing": {
    name: "DNS Sinkholing",
    subtitle: "Redirect C2 domains to an internal sinkhole IP",
    fullName: "Malicious Domain DNS Sinkholing & C2 Containment",
    description:
      "Malware on the internal network tries to resolve a Command & Control domain (evil-c2.example) to fetch instructions. The internal DNS Resolver, backed by threat intelligence, redirects resolution to a local Sinkhole IP.",
    targetLabel: "Internal Recursive DNS Resolver",
    mitigationSummary: "DNS RPZ Sinkhole + SIEM Telemetry",
    nodeNames: {
      "victim-browser": { name: "Infected Host" },
      "c2-server": { name: "Real C2 Server" },
    },
    attackFlow: {
      step1Title: "Malware Queries C2 Domain via DNS",
      step1Summary: "Looking up the IP address of evil-c2.example",
      step1Detail:
        "The infected host sends a DNS A record query for an external C2 domain with no threat-intel filter on the resolver.",
      step1Badge: "C2 LOOKUP",
      step2Title: "Resolver Returns Real C2 IP",
      step2Summary: "Malware connects to the external C2 server",
      step2Detail:
        "Because the domain is unblocked, the resolver returns the C2 IP and malware establishes an outbound command channel.",
      step2Badge: "C2 CONNECTED",
      packet1Label: "DNS Query A evil-c2.example",
      packet1Info: "C2 domain resolved without a Response Policy Zone block",
      packet2Label: "Beacon HTTPS → 198.51.100.99",
      packet2Info: "Malware successfully contacts the Command & Control server",
      outroTitle: "C2 Communication Flows Unimpeded",
      outroSubtitle: "DNS resolver returns the attacker's server address",
      outroSummary:
        "Enable DNS Response Policy Zones (RPZ) / Threat Intel Sinkholing to sever C2 channels at the DNS layer.",
    },
    defendFlow: {
      stepTitle: "DNS RPZ Redirects evil-c2.example to Sinkhole 10.0.99.99",
      stepSummary: "C2 channel severed & infected host immediately identified",
      stepDetail:
        "The internal resolver matches the domain against Threat Intel feeds, returns the local Sinkhole IP (10.0.99.99), and logs the requesting host IP to SIEM.",
      guardBadge: "DNS SINKHOLE",
      ruleName: "Redirect C2/Malware Domains to Internal Sinkhole IP",
      sensor: "DNS RPZ Resolver + SIEM",
      matchedInput: "DNS Query A evil-c2.example from 192.0.2.15",
      explanation:
        "Unlike a plain NXDOMAIN block, a sinkhole captures follow-up host traffic so SOC knows exactly which machine is infected.",
      mitigationHint:
        "Pair DNS Sinkholing with firewall blocks on direct outbound DNS/DoH (ports 53/853).",
      blockPacketLabel: "DNS Answer → 10.0.99.99 (Sinkhole)",
      blockInfo: "C2 domain redirected to sinkhole & SOC alert triggered",
      outroTitle: "C2 Channel Severed via DNS Sinkholing",
      outroSubtitle: "Malware fails to reach C2 & infected host is traced",
      outroSummary:
        "DNS RPZ Sinkholing is a fast, low-cost control to disrupt malware communications.",
    },
    mitigation: {
      title: "Configure Response Policy Zones (RPZ) pointing to an internal sinkhole IP",
      vulnerableSnippet: `# Resolver forwards all outbound domains without a threat-intel RPZ`,
      secureSnippet: `# BIND / Unbound RPZ Sinkhole Zone\nevil-c2.example.   IN  A   10.0.99.99   ; Sinkhole IP + SIEM Log`,
      explanation:
        "Every query to a C2 domain resolves to a local sinkhole IP that triggers a SOC investigation.",
    },
  },

  "insider-threat": {
    name: "Insider Threat",
    subtitle: "Abuse of legitimate admin privileges outside business hours",
    fullName: "Malicious Privileged Insider Data Theft & Backdoor Persistence",
    description:
      "An employee with legitimate admin access (or an account slated for resignation) logs in at 2:00 AM, creates a backup admin account, and exports the entire customer database to personal cloud storage.",
    targetLabel: "Customer Database & Internal IAM",
    mitigationSummary: "PAM Just-in-Time (JIT) + UEBA Anomaly Lock",
    nodeNames: {
      "victim-browser": { name: "Internal Admin (Insider)" },
      router: { name: "Internal VPN" },
    },
    attackFlow: {
      step1Title: "Legitimate Admin Logs In at 02:00 AM & Dumps DB",
      step1Summary: "Uses valid credentials without triggering failed-login alarms",
      step1Detail:
        "Because the account holds permanent full privileges (standing privilege), firewalls and standard auth treat the traffic as legitimate.",
      step1Badge: "ABUSE PRIV",
      step2Title: "Exfiltrates 1.5M Records & Plants Backdoor Account",
      step2Summary: "Database copied before employment ends",
      step2Detail:
        "The insider downloads a full SQL dump while adding an SSH key or spare user to retain access after resigning.",
      step2Badge: "INSIDER LEAK",
      packet1Label: "PGSQL pg_dump customers_prod (02:14 AM)",
      packet1Info:
        "Authorized access copies all customer PII tables outside business hours",
      packet2Label: "CREATE USER svc_backup SUPERUSER",
      packet2Info: "Backdoor account created by internal admin",
      outroTitle: "Major Data Breach by an Insider",
      outroSubtitle:
        "Standing privileges without PAM & UEBA miss malicious intent",
      outroSummary:
        "Eliminate standing admin rights (use approval-based PAM Just-in-Time), monitor behavior with UEBA, and revoke access immediately at offboarding.",
    },
    defendFlow: {
      stepTitle: "UEBA Anomaly + PAM JIT Revokes Session Instantly",
      stepSummary: "Bulk export at 02:00 AM without a JIT ticket is frozen",
      stepDetail:
        "PAM requires an approval ticket for production DB access, and UEBA flags the off-hours access and query volume, killing the session and alerting SOC.",
      guardBadge: "PAM JIT + UEBA",
      ruleName: "Block Off-Hours Bulk Exports & Require PAM Just-in-Time",
      sensor: "PAM + UEBA + SIEM",
      matchedInput:
        "Off-hours pg_dump without JIT ticket by user on offboarding watchlist",
      explanation:
        "Zero Standing Privileges (ZSP) ensures no employee holds permanent DB dump access without peer/manager approval.",
      mitigationHint:
        "Integrate HR offboarding workflows with IAM to automatically restrict risky access.",
      blockPacketLabel: "403 Session Terminated (JIT Required)",
      blockInfo: "Insider session cut by UEBA & backdoor account creation denied",
      outroTitle: "Insider Threat Contained",
      outroSubtitle:
        "Zero Standing Privilege & UEBA stop internal data theft",
      outroSummary:
        "PAM Just-in-Time and UEBA behavioral analytics close insider threat blind spots.",
    },
    mitigation: {
      title: "Replace permanent admin rights with ticket-based Just-in-Time (JIT) access",
      secureSnippet: `pam_just_in_time_approval: required # Max 1-hour TTL\nueba_offhours_export_threshold: 1000_rows\nauto_revoke_session_on_anomaly: true`,
      explanation:
        "Every production access request requires time-bound approval and is monitored by UEBA.",
    },
  },
};
