import type { FullEnTranslation } from "../types";

export const ARP_SPOOFING_EN: FullEnTranslation = {
  subtitle: "Layer-2 cache poisoning & MITM",
  overview: {
    fullName: "ARP Cache Poisoning (Man-in-the-Middle)",
    description:
      "ARP is stateless and unauthenticated: any host on the local Ethernet segment can send spoofed ARP replies claiming the gateway IP. The victim overwrites its ARP table and routes outbound traffic through the attacker.",
    facts: [
      { label: "Category", value: "Network Security (Layer 2)" },
      { label: "ATT&CK", value: "T1557.002 (ARP Cache Poisoning)" },
      { label: "EtherType", value: "0x0806 (ARP)" },
      { label: "Frame Size", value: "42 bytes (Eth II + ARP)" },
      { label: "Mitigation", value: "Dynamic ARP Inspection (DAI)" },
    ],
  },
  mitigation: {
    title: "Enable DHCP Snooping + Dynamic ARP Inspection (DAI) on access switches",
    vulnerableSnippet: `# Default L2 switch: forwards all ARP replies in VLAN without inspection
interface GigabitEthernet0/1
 switchport mode access`,
    secureSnippet: `# Secure L2 switch: validate ARP IP-to-MAC against DHCP Snooping table
ip dhcp snooping
ip arp inspection vlan 10
interface GigabitEthernet0/24
 ip arp inspection trust   # trust only uplink to legitimate gateway`,
    explanation:
      "With Dynamic ARP Inspection (DAI), untrusted access ports cannot claim another host's or gateway's IP; forged frames are dropped immediately.",
  },
  branches: {
    attack: {
      nodeLabels: {
        "victim-browser": { name: "Victim Host", address: "192.0.2.15" },
        router: { name: "Gateway", address: "192.0.2.1" },
        attacker: { name: "Malicious Host", address: "192.0.2.66" },
      },
      steps: [
        {
          title: "Normal ARP Resolution",
          summary: "Victim maps gateway IP to legitimate router MAC",
          detail:
            "Initially, the victim broadcasts an ARP Request asking who owns 192.0.2.1 and caches the legitimate router MAC address.",
          nodeStates: {
            router: "LEGIT GW",
          },
          facts: [
            { label: "Gateway IP", value: "192.0.2.1" },
            { label: "Legitimate MAC", value: "00:00:5e:00:53:01" },
          ],
        },
        {
          title: "Inject Spoofed ARP Reply",
          summary: "Attacker claims 192.0.2.1 resides at attacker's MAC",
          detail:
            "The attacker sends an unsolicited ARP Reply (Opcode 2) directly to the victim claiming that 192.0.2.1 now maps to the attacker's MAC address.",
          nodeStates: {
            attacker: "SPOOFING",
            "victim-browser": "POISONED",
          },
          facts: [
            { label: "Opcode", value: "2 (Unsolicited Reply)" },
            { label: "Spoofed Sender", value: "192.0.2.1 → 00:00:5e:00:53:66" },
          ],
        },
        {
          title: "Traffic Redirected (MITM)",
          summary: "Victim forwards gateway frames through the attacker",
          detail:
            "Every outbound packet from the victim to the internet now passes through the attacker's NIC first, enabling sniffing or packet tampering.",
          nodeStates: {
            attacker: "ACTIVE MITM",
          },
          facts: [
            { label: "Position", value: "On-path Layer-2 MITM" },
            { label: "Risk", value: "Eavesdropping / DNS hijacking" },
          ],
        },
      ],
      events: {
        "arp-atk-1": {
          packetLabel: "ARP Who has 192.0.2.1?",
          info: "Who has 192.0.2.1? Tell 192.0.2.15",
          inspector: {
            seenOn: "Local Ethernet VLAN 10",
          },
        },
        "arp-atk-2": {
          packetLabel: "Spoofed ARP: 192.0.2.1 is at :66",
          info: "192.0.2.1 is at 00:00:5e:00:53:66 (spoofed reply)",
          inspector: {
            seenOn: "Local Ethernet VLAN 10",
          },
        },
        "arp-atk-3": {
          packetLabel: "Victim traffic redirected to Attacker",
          info: "Outbound frames sent to poisoned gateway MAC",
        },
      },
      outro: {
        title: "ARP Cache Successfully Poisoned",
        subtitle: "Stateless ARP allows MAC address spoofing",
        summary:
          "Because classic ARP does not verify sender identity, a single 42-byte forged reply is enough to hijack the victim's default route.",
        facts: [
          { label: "Frame Size", value: "42 bytes" },
          { label: "Switch Defense", value: "Dynamic ARP Inspection" },
        ],
      },
    },
    defend: {
      nodeLabels: {
        attacker: { name: "Malicious Host", address: "192.0.2.66" },
        router: { name: "DAI Switch + GW", address: "192.0.2.1" },
        "victim-browser": { name: "Victim Host", address: "192.0.2.15" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      steps: [
        {
          title: "Switch Intercepts Spoofed ARP",
          summary: "DAI validates sender IP/MAC against binding table",
          detail:
            "When the malicious host sends an ARP Reply claiming 192.0.2.1, the DAI-enabled switch checks the DHCP Snooping binding table and detects a mismatch.",
          nodeStates: {
            router: "DAI BLOCK",
            siem: "PORT VIOLATION",
          },
          facts: [
            { label: "Expected MAC", value: "00:00:5e:00:53:01" },
            { label: "Claimed MAC", value: "00:00:5e:00:53:66" },
          ],
        },
      ],
      events: {
        "arp-def-1": {
          packetLabel: "Spoofed ARP Dropped by DAI",
          info: "DROPPED by Dynamic ARP Inspection (invalid IP/MAC binding)",
          inspector: {
            seenOn: "Untrusted Access Port Gi0/1 (DROPPED)",
          },
        },
        "arp-def-2": {
          packetLabel: "Alert DAI_INVALID_ARP_PACKET",
          info: "SW_DAI-4-DHCP_SNOOPING_DENY on port Gi0/1",
          inspector: {
            telemetry: {
              sensor: "Switch Dynamic ARP Inspection",
              ruleName: "Invalid ARP IP-to-MAC Binding on Untrusted Port",
              matchedInput: "Sender 192.0.2.1 @ 00:00:5e:00:53:66",
              explanation:
                "The access switch verifies ARP packet contents against the DHCP Snooping database and drops forged frames before they reach the Victim Host.",
            },
          },
        },
      },
      outro: {
        title: "ARP Poisoning Blocked at Switch",
        subtitle: "Victim ARP table remains clean",
        summary:
          "Dynamic ARP Inspection prevents Layer-2 spoofing directly at access ports and triggers an immediate port-violation alert.",
        facts: [
          { label: "Control", value: "DHCP Snooping + DAI" },
          { label: "Victim Cache", value: "Unchanged" },
        ],
      },
    },
  },
};
