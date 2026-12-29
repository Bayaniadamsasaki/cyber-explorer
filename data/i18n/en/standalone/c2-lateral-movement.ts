import type { FullEnTranslation } from "../types";

export const C2_LATERAL_MOVEMENT_EN: FullEnTranslation = {
  name: "C2 Beacon & Lateral",
  subtitle: "SOC detection & Zero Trust isolation",
  overview: {
    fullName: "Command & Control Beaconing and Lateral Movement to AD",
    description:
      "Once a workstation is infected with malware, the agent sends periodic beacons to an external C2 server and attempts lateral movement toward the Domain Controller. This simulation contrasts a flat network against Zero Trust segmentation + EDR.",
    facts: [
      { label: "Category", value: "Defense / Blue Team SOC" },
      { label: "ATT&CK", value: "T1071 (C2) + T1021 (Lateral Movement)" },
      { label: "Final Target", value: "Domain Controller (AD)" },
      { label: "Mitigation", value: "EDR Isolate + Egress Filtering + ZTNA" },
    ],
  },
  mitigation: {
    title: "Enforce Zero Trust micro-segmentation + automated EDR isolation",
    vulnerableSnippet: `# Flat network: workstations freely reach DC ports 445/389 & unrestricted egress
allow: workstation -> any:any`,
    secureSnippet: `# Zero Trust + EDR: block endpoint-to-endpoint SMB, allow egress via verified proxy only
policy:
  workstation_egress: allowlist_proxy_only
  lateral_smb_445: deny
  edr_auto_contain_on: "C2_BEACON_PERIODIC"`,
    explanation:
      "Restricting lateral access (ports 445/3389) from workstations and enabling automated EDR quarantine upon C2 beacon detection breaks the attack chain before the Domain Controller falls.",
  },
  branches: {
    attack: {
      nodeLabels: {
        "victim-browser": { name: "Infected Endpoint", address: "192.0.2.15" },
        router: { name: "Edge Router", address: "192.0.2.1" },
        internet: { name: "Internet", address: "Public Path" },
        "c2-server": { name: "C2 Server", address: "198.51.100.99" },
        "domain-controller": { name: "Domain Controller", address: "10.0.0.10" },
      },
      steps: [
        {
          title: "Malware Sends Beacons to C2",
          summary: "Periodic outbound HTTPS connections to C2 Server",
          detail:
            "The infected endpoint contacts the external Command & Control server to fetch instructions and credential-harvesting tools.",
          nodeStates: {
            "victim-browser": "BEACON",
            "c2-server": "TASKING",
          },
          facts: [
            { label: "Interval", value: "Every 30 seconds (10% jitter)" },
            { label: "Egress Filter", value: "Unrestricted" },
          ],
        },
        {
          title: "Lateral Movement to Domain Controller",
          summary: "Attacker abuses local credentials over SMB",
          detail:
            "On a flat network without micro-segmentation, the attacker executes commands remotely via SMB (445) against the Domain Controller to take over the entire domain.",
          nodeStates: {
            "domain-controller": "COMPROMISED",
          },
          facts: [
            { label: "Protocol", value: "SMB / Kerberos (445)" },
            { label: "Impact", value: "Domain Admin Takeover" },
          ],
        },
      ],
      events: {
        "c2-atk-1": {
          packetLabel: "HTTPS Beacon → 198.51.100.99",
          info: "Periodic C2 check-in from infected endpoint",
        },
        "c2-atk-2": {
          packetLabel: "Task: Dump LSASS & Lateral SMB",
          info: "C2 issues lateral movement tasking",
        },
        "c2-atk-3": {
          packetLabel: "SMB Lateral Execution → 10.0.0.10:445",
          info: "Lateral authentication & service execution on Domain Controller",
        },
      },
      outro: {
        title: "Domain Controller Compromised",
        subtitle: "Unrestricted egress & flat network accelerate escalation",
        summary:
          "Without outbound beacon monitoring and internal SMB restrictions, a single infected endpoint can bring down the entire Active Directory.",
        facts: [
          { label: "Root Cause", value: "Flat LAN + no EDR containment" },
          { label: "Fix", value: "Zero Trust + Egress Proxy" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        "victim-browser": { name: "Endpoint (Isolated)", address: "192.0.2.15" },
        router: { name: "ZTNA / Firewall", address: "192.0.2.1" },
        siem: { name: "EDR + SIEM SOC", address: "10.0.99.50" },
        "domain-controller": { name: "Domain Controller", address: "10.0.0.10" },
      },
      steps: [
        {
          title: "SIEM Detects Beacon Pattern & Isolates Host",
          summary: "Firewall severs C2 egress and blocks lateral SMB",
          detail:
            "EDR and the ZTNA Firewall detect the unregistered C2 beacon pattern, automatically quarantine the endpoint, and block all SMB traffic toward the Domain Controller.",
          nodeStates: {
            "victim-browser": "EDR QUARANTINE",
            router: "DENY 445",
            siem: "CONTAINED",
            "domain-controller": "PROTECTED",
          },
          facts: [
            { label: "Automated Response", value: "Host Isolation < 2 seconds" },
            { label: "AD Status", value: "Safe (0 lateral sessions)" },
          ],
        },
      ],
      events: {
        "c2-def-1": {
          packetLabel: "C2 Egress Blocked by Egress Policy",
          info: "Connection to unknown C2 IP severed by ZTNA Firewall",
        },
        "c2-def-2": {
          packetLabel: "EDR Auto-Contain: Host 192.0.2.15 Isolated",
          info: "EDR quarantined endpoint & blocked SMB port 445 to AD",
          inspector: {
            telemetry: {
              sensor: "EDR + ZTNA Micro-Segmentation",
              ruleName: "Auto-Isolate Host on C2 Detection & Block Lateral SMB",
              matchedInput: "Periodic HTTPS Beacon → 198.51.100.99 + SMB 445 Probe",
              explanation:
                "Zero Trust policies restrict east-west communication between workstations and core servers, while EDR severs network access on the infected host before escalation.",
            },
          },
        },
      },
      outro: {
        title: "Attack Stopped Before Lateral Movement",
        subtitle: "Zero Trust & EDR Containment protect Domain Controller",
        summary:
          "Combining an egress allowlist, east-west SMB blocking, and automated EDR quarantine contains the incident to a single device.",
        facts: [
          { label: "Control", value: "EDR Isolation + ZTNA" },
          { label: "Business Impact", value: "Domain Controller Safe" },
        ],
      },
    },
  },
};
