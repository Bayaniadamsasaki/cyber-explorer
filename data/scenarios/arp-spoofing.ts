import { buildArpWirePayload } from "@/engine/wire-builder";
import type { ScenarioDefinition } from "@/types/scenario";

const VICTIM_MAC = "00:00:5e:00:53:10";
const ROUTER_MAC = "00:00:5e:00:53:01";
const ATTACKER_MAC = "00:00:5e:00:53:66";

export const arpSpoofingScenario: ScenarioDefinition = {
  id: "arp-spoofing",
  name: "ARP Spoofing",
  subtitle: "Layer-2 cache poisoning & MITM",
  category: "network",
  severity: "high",
  primaryPhase: 6,
  tags: ["CWE-290", "MITRE T1557.002", "Layer 2"],
  overview: {
    fullName: "ARP Cache Poisoning (Man-in-the-Middle)",
    description:
      "ARP is stateless and unauthenticated: any host on a local Ethernet segment can send unsolicited ARP Replies claiming to own the gateway IP. Victims overwrite their ARP table and route outbound traffic through the attacker.",
    facts: [
      { label: "Category", value: "Network Security (Layer 2)" },
      { label: "ATT&CK", value: "T1557.002 (ARP Cache Poisoning)" },
      { label: "EtherType", value: "0x0806 (ARP)" },
      { label: "Frame Size", value: "42 bytes (Eth II + ARP)" },
      { label: "Mitigation", value: "Dynamic ARP Inspection (DAI)" },
    ],
  },
  legend: [
    { tone: "amber", label: "Legitimate ARP" },
    { tone: "red", label: "Forged ARP Reply" },
    { tone: "green", label: "DAI Dropped" },
    { tone: "violet", label: "Switch Telemetry" },
  ],
  mitigation: {
    title: "Enable DHCP Snooping + Dynamic ARP Inspection (DAI) on access switch",
    language: "nginx",
    vulnerableSnippet: `# Default L2 switch: blindly forwards every ARP reply on the VLAN
interface GigabitEthernet0/1
 switchport mode access`,
    secureSnippet: `# Hardened L2 switch: validates ARP IP-to-MAC against DHCP Snooping binding table
ip dhcp snooping
ip arp inspection vlan 10
interface GigabitEthernet0/24
 ip arp inspection trust   # uplink to real gateway only`,
    explanation:
      "With Dynamic ARP Inspection (DAI), untrusted access ports cannot claim another host's IP or the gateway's IP; forged replies are immediately dropped.",
  },
  branches: {
    attack: {
      nodes: ["victim-browser", "router", "attacker"],
      nodeLabels: {
        "victim-browser": { name: "Victim Host", address: "192.0.2.15" },
        router: { name: "Gateway", address: "192.0.2.1" },
        attacker: { name: "Rogue Host", address: "192.0.2.66" },
      },
      latency: {
        "victim-browser-router": 0.002,
        "attacker-victim-browser": 0.002,
        "attacker-router": 0.002,
      },
      steps: [
        {
          index: 0,
          title: "Normal ARP Resolution",
          summary: "Victim maps gateway IP to real router MAC",
          detail:
            "Initially, the victim broadcasts an ARP Request asking who has 192.0.2.1 and caches the genuine router MAC address.",
          killChainPhase: 1,
          focusNodes: ["victim-browser", "router"],
          nodeStates: {
            router: { badge: "REAL GW", tone: "neutral" },
          },
          facts: [
            { label: "Gateway IP", value: "192.0.2.1" },
            { label: "Genuine MAC", value: ROUTER_MAC },
          ],
        },
        {
          index: 1,
          title: "Inject Forged ARP Reply",
          summary: "Attacker claims 192.0.2.1 is at attacker MAC",
          detail:
            "The attacker sends an unsolicited ARP Reply (Opcode 2) directly to the victim declaring that 192.0.2.1 now lives at the attacker's MAC address.",
          killChainPhase: 6,
          focusNodes: ["attacker", "victim-browser"],
          nodeStates: {
            attacker: { badge: "SPOOFING", tone: "attacker" },
            "victim-browser": { badge: "POISONED", tone: "compromised" },
          },
          facts: [
            { label: "Opcode", value: "2 (Unsolicited Reply)" },
            { label: "Forged Sender", value: `192.0.2.1 → ${ATTACKER_MAC}` },
          ],
        },
        {
          index: 2,
          title: "Traffic Redirected (MITM)",
          summary: "Victim sends gateway frames to attacker",
          detail:
            "Every packet the victim sends toward the internet now hits the attacker's NIC first, enabling passive sniffing or tampering before forwarding.",
          killChainPhase: 7,
          focusNodes: ["victim-browser", "attacker", "router"],
          nodeStates: {
            attacker: { badge: "MITM ACTIVE", tone: "attacker" },
          },
          facts: [
            { label: "Position", value: "On-path Layer-2 MITM" },
            { label: "Risk", value: "Cleartext sniffing / DNS hijack" },
          ],
        },
      ],
      events: [
        {
          id: "arp-atk-1",
          stepIndex: 0,
          type: "packet",
          from: "victim-browser",
          to: "router",
          tone: "amber",
          packetLabel: "ARP Who has 192.0.2.1?",
          row: {
            no: 1,
            timeSec: 0.0,
            source: VICTIM_MAC,
            destination: "ff:ff:ff:ff:ff:ff",
            protocol: "ARP",
            info: "Who has 192.0.2.1? Tell 192.0.2.15",
            sizeLabel: "42 B",
            status: "normal",
          },
          inspector: buildArpWirePayload({
            seenOn: "Local Ethernet VLAN 10",
            srcMac: VICTIM_MAC,
            dstMac: "ff:ff:ff:ff:ff:ff",
            opcode: 1,
            senderMac: VICTIM_MAC,
            senderIp: "192.0.2.15",
            targetMac: "00:00:00:00:00:00",
            targetIp: "192.0.2.1",
          }),
        },
        {
          id: "arp-atk-2",
          stepIndex: 1,
          type: "packet",
          from: "attacker",
          to: "victim-browser",
          tone: "red",
          packetLabel: "Forged ARP: 192.0.2.1 is at :66",
          row: {
            no: 2,
            timeSec: 0.015,
            source: ATTACKER_MAC,
            destination: VICTIM_MAC,
            protocol: "ARP",
            info: `192.0.2.1 is at ${ATTACKER_MAC} (spoofed reply)`,
            sizeLabel: "42 B",
            status: "exploit",
          },
          inspector: buildArpWirePayload({
            seenOn: "Local Ethernet VLAN 10",
            srcMac: ATTACKER_MAC,
            dstMac: VICTIM_MAC,
            opcode: 2,
            senderMac: ATTACKER_MAC,
            senderIp: "192.0.2.1",
            targetMac: VICTIM_MAC,
            targetIp: "192.0.2.15",
            isSpoofed: true,
          }),
        },
        {
          id: "arp-atk-3",
          stepIndex: 2,
          type: "packet",
          from: "victim-browser",
          to: "attacker",
          tone: "red",
          packetLabel: "Victim traffic routed via Attacker",
          row: {
            no: 3,
            timeSec: 0.025,
            source: "192.0.2.15",
            destination: "192.0.2.66",
            protocol: "TCP",
            info: "Outbound frame sent to poisoned gateway MAC",
            sizeLabel: "74 B",
            status: "exploit",
          },
        },
      ],
      outro: {
        title: "ARP Cache Poisoned",
        subtitle: "Stateless ARP allowed MAC impersonation",
        summary:
          "Because classic ARP verifies neither identity nor prior requests, a single 42-byte spoofed reply hijacked the victim's default route.",
        facts: [
          { label: "Frame Size", value: "42 bytes" },
          { label: "Switch Defense", value: "Dynamic ARP Inspection" },
        ],
      },
    },
    defend: {
      nodes: ["attacker", "router", "victim-browser", "siem"],
      nodeLabels: {
        attacker: { name: "Rogue Host", address: "192.0.2.66" },
        router: { name: "DAI Switch + GW", address: "192.0.2.1" },
        "victim-browser": { name: "Victim Host", address: "192.0.2.15" },
        siem: { name: "SIEM / SOC", address: "10.0.99.50" },
      },
      latency: {
        "attacker-router": 0.002,
        "router-siem": 0.004,
      },
      steps: [
        {
          index: 0,
          title: "Switch Intercepts Forged ARP",
          summary: "DAI compares Sender IP/MAC against binding table",
          detail:
            "When the rogue host sends an ARP Reply claiming 192.0.2.1, the DAI-enabled switch checks its DHCP Snooping table and spots the mismatch.",
          killChainPhase: 6,
          focusNodes: ["attacker", "router", "siem"],
          nodeStates: {
            router: { badge: "DAI DROP", tone: "defense" },
            siem: { badge: "PORT VIOLATION", tone: "defense" },
          },
          facts: [
            { label: "Expected MAC", value: ROUTER_MAC },
            { label: "Claimed MAC", value: ATTACKER_MAC },
          ],
        },
      ],
      events: [
        {
          id: "arp-def-1",
          stepIndex: 0,
          type: "block",
          from: "attacker",
          to: "router",
          tone: "green",
          packetLabel: "Forged ARP Dropped by DAI",
          row: {
            no: 1,
            timeSec: 0.0,
            source: ATTACKER_MAC,
            destination: VICTIM_MAC,
            protocol: "ARP",
            info: "DROPPED by Dynamic ARP Inspection (invalid IP/MAC binding)",
            sizeLabel: "42 B",
            status: "blocked",
          },
          inspector: buildArpWirePayload({
            seenOn: "Untrusted Access Port Gi0/1 (DROPPED)",
            srcMac: ATTACKER_MAC,
            dstMac: VICTIM_MAC,
            opcode: 2,
            senderMac: ATTACKER_MAC,
            senderIp: "192.0.2.1",
            targetMac: VICTIM_MAC,
            targetIp: "192.0.2.15",
            isSpoofed: true,
          }),
        },
        {
          id: "arp-def-2",
          stepIndex: 0,
          type: "alert",
          from: "router",
          to: "siem",
          tone: "violet",
          packetLabel: "DAI_INVALID_ARP_PACKET Alert",
          row: {
            no: 2,
            timeSec: 0.004,
            source: "192.0.2.1",
            destination: "10.0.99.50",
            protocol: "SYSLOG",
            info: "SW_DAI-4-DHCP_SNOOPING_DENY on Gi0/1",
            sizeLabel: "196 B",
            status: "blocked",
          },
          inspector: {
            kind: "telemetry",
            sensor: "Switch Dynamic ARP Inspection",
            action: "BLOCK",
            severity: "high",
            ruleId: "SW_DAI-4-DHCP_SNOOPING_DENY",
            ruleName: "Invalid ARP IP-to-MAC Binding on Untrusted Port",
            matchedInput: `Sender 192.0.2.1 @ ${ATTACKER_MAC}`,
            explanation:
              "Access switch verified the ARP body against its DHCP Snooping database and dropped the spoofed frame before it reached Victim Host.",
          },
        },
      ],
      outro: {
        title: "ARP Poisoning Blocked at Switch",
        subtitle: "Victim ARP table stayed clean",
        summary:
          "Dynamic ARP Inspection prevents Layer-2 spoofing right at the access port and raises an immediate switchport violation alert.",
        facts: [
          { label: "Control", value: "DHCP Snooping + DAI" },
          { label: "Victim Cache", value: "Unmodified" },
        ],
      },
    },
  },
};
