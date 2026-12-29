import { AUTH_PACK_EN } from "@/data/i18n/en/auth-pack";
import { CLOUD_PACK_EN } from "@/data/i18n/en/cloud-pack";
import { DEFENSE_PACK_EN } from "@/data/i18n/en/defense-pack";
import { NETWORK_PACK_EN } from "@/data/i18n/en/network-pack";
import { STANDALONE_EN } from "@/data/i18n/en/standalone";
import type {
  BranchEnPatch,
  CompactEnTranslation,
  FullEnTranslation,
  InspectorEnPatch,
} from "@/data/i18n/en/types";
import { WEB_PACK_EN } from "@/data/i18n/en/web-pack";
import type { LocaleMode } from "@/engine/storage";
import type { InspectorPayload, WireHexPayload } from "@/types/inspector";
import type { ScenarioBranch, ScenarioDefinition } from "@/types/scenario";
import type { TopologyNodeId } from "@/types/topology";

const COMPACT_EN_MAP: Record<string, CompactEnTranslation> = {
  ...WEB_PACK_EN,
  ...AUTH_PACK_EN,
  ...NETWORK_PACK_EN,
  ...CLOUD_PACK_EN,
  ...DEFENSE_PACK_EN,
};

const NODE_TEXT_EN_REPLACEMENTS: Record<string, string> = {
  Penyerang: "Attacker",
  "Jalur Publik": "Public Path",
  "Browser Korban": "Victim Browser",
  "Router Tepi": "Edge Router",
  "Aplikasi Web": "Web App",
  "API Internal": "Internal API",
  "Basis Data": "Database",
  "Resolver DNS": "DNS Resolver",
  "Server C2": "C2 Server",
  "Endpoint Korban": "Victim Endpoint",
  "Email Korban": "Victim Email",
  "Ponsel Korban": "Victim Phone",
  "Kolektor Penyerang": "Attacker Collector",
  "Switch L2": "L2 Switch",
};

const WIRE_TEXT_EN_MAP: Record<string, string> = {
  "ARP (Balasan Palsu / Spoofed)": "ARP (Spoofed Reply)",
  "Siapa pemilik IP?": "Who has IP?",
  "Berada di MAC": "Is at MAC",
  "MAC Tujuan": "Destination MAC",
  "MAC Sumber": "Source MAC",
  "Frame broadcast yang dikirim ke semua host dalam segmen L2.":
    "Broadcast frame sent to all hosts on the local L2 segment.",
  "Alamat hardware Layer-2 tujuan di switch lokal.":
    "Destination Layer-2 hardware address on the local switch.",
  "Kartu jaringan yang memancarkan frame ini.":
    "Network interface emitting this frame.",
  "Menandakan isi frame adalah pesan ARP.":
    "Indicates the frame payload is an ARP message.",
  "ARP Reply tanpa permintaan: menimpa cache ARP korban secara sepihak.":
    "Unsolicited ARP Reply: overwrites the victim ARP cache unilaterally.",
  "Kode operasi ARP.": "ARP operation code.",
  "Alamat MAC Pengirim": "Sender MAC Address",
  "Penyerang menyisipkan MAC miliknya sambil mengklaim IP gateway.":
    "Attacker injects its own MAC while claiming the gateway IP.",
  "Alamat hardware pengirim.": "Sender hardware address.",
  "Alamat IP Pengirim": "Sender IP Address",
  "Identitas palsu: mengaku sebagai default gateway!":
    "Spoofed identity: impersonating the default gateway!",
  "Alamat IPv4 pengirim.": "Sender IPv4 address.",
  "Alamat MAC Target": "Target MAC Address",
  "Alamat IP Target": "Target IP Address",
  "IP Sumber": "Source IP",
  "IP sumber dipalsukan secara acak agar server mengirim SYN-ACK ke host yang tidak pernah meminta.":
    "Source IP is spoofed randomly so the server sends SYN-ACK to hosts that never initiated a handshake.",
  "IP Tujuan": "Destination IP",
  "Port Sumber → Tujuan": "Source → Destination Port",
  "Flags TCP": "TCP Flags",
  "Meminta alokasi slot half-open connection di tabel SYN backlog server.":
    "Requests a half-open connection slot in the server SYN backlog table.",
  "DNS (Respons Palsu)": "DNS (Spoofed Response)",
  "Penyerang menebak/membalap Transaction ID sebelum server DNS asli membalas.":
    "Attacker guesses/races the Transaction ID before the authoritative DNS server responds.",
  "ID pencocokan query dan response DNS.":
    "DNS query and response correlation ID.",
  "Alamat IP Jawaban": "Answer IP Address",
  "IP jahat milik penyerang di-cache oleh resolver selama TTL!":
    "Attacker malicious IP is cached by the resolver for the entire TTL!",
  "IP resmi server bank.": "Legitimate bank server IP.",
};

function translateWireText(text: string): string {
  if (WIRE_TEXT_EN_MAP[text]) return WIRE_TEXT_EN_MAP[text];
  return text
    .replace("Segmen 1 (Router)", "Segment 1 (Router)")
    .replace("Router → Target", "Router → Target")
    .replace("Resolver → ", "Resolver → ")
    .replace("Penyerang → Resolver", "Attacker → Resolver")
    .replace("Penyerang → ", "Attacker → ")
    .replace("Penyerang", "Attacker")
    .replace("Jalur Publik", "Public Path")
    .replace("Browser Korban", "Victim Browser")
    .replace("Basis Data", "Database");
}

function translateWirePayloadToEn(wire: WireHexPayload): WireHexPayload {
  return {
    ...wire,
    seenOn: translateWireText(wire.seenOn),
    layers: wire.layers.map((layer) => ({
      ...layer,
      name: WIRE_TEXT_EN_MAP[layer.name] ?? layer.name,
      summary: layer.summary
        ? WIRE_TEXT_EN_MAP[layer.summary] ?? layer.summary
        : undefined,
    })),
    fields: wire.fields.map((field) => ({
      ...field,
      name: WIRE_TEXT_EN_MAP[field.name] ?? field.name,
      note: field.note
        ? WIRE_TEXT_EN_MAP[field.note] ?? field.note
        : undefined,
    })),
  };
}

function translateNodeLabel(
  entry: { name: string; address: string },
  override?: { name?: string; address?: string }
): { name: string; address: string } {
  return {
    name: override?.name ?? NODE_TEXT_EN_REPLACEMENTS[entry.name] ?? entry.name,
    address:
      override?.address ??
      NODE_TEXT_EN_REPLACEMENTS[entry.address] ??
      entry.address,
  };
}

function applyInspectorPatch(
  inspector: InspectorPayload | undefined,
  patch: InspectorEnPatch | undefined
): InspectorPayload | undefined {
  if (!inspector) return undefined;
  if (inspector.kind === "wire") {
    const baseWire = translateWirePayloadToEn(inspector);
    if (!patch) return baseWire;
    return {
      ...baseWire,
      seenOn: patch.seenOn ?? baseWire.seenOn,
      layers: baseWire.layers.map((layer) => {
        const layerPatch = patch.wireLayers?.[layer.id];
        return layerPatch
          ? {
              ...layer,
              name: layerPatch.name ?? layer.name,
              summary: layerPatch.summary ?? layer.summary,
            }
          : layer;
      }),
      fields: baseWire.fields.map((field, idx) => {
        const fieldPatch = patch.wireFields?.[idx];
        return fieldPatch
          ? {
              ...field,
              name: fieldPatch.name ?? field.name,
              value: fieldPatch.value ?? field.value,
              note: fieldPatch.note ?? field.note,
            }
          : field;
      }),
    };
  }
  if (!patch) return inspector;
  if (inspector.kind === "http") {
    return {
      ...inspector,
      seenOn: patch.seenOn ?? translateWireText(inspector.seenOn),
      highlights: inspector.highlights.map((h, idx) => {
        const hp = patch.highlights?.[idx];
        return hp
          ? {
              ...h,
              label: hp.label,
              explanation: hp.explanation,
            }
          : h;
      }),
      decodedSections: inspector.decodedSections?.map((sec, sIdx) => {
        const sp = patch.decodedSections?.[sIdx];
        return sp
          ? {
              title: sp.title,
              entries: sec.entries.map((entry, eIdx) => {
                const ep = sp.entries[eIdx];
                return ep
                  ? {
                      ...entry,
                      key: ep.key ?? entry.key,
                      value: ep.value ?? entry.value,
                      note: ep.note ?? entry.note,
                    }
                  : entry;
              }),
            }
          : sec;
      }),
    };
  }
  return {
    ...inspector,
    sensor: patch.telemetry?.sensor ?? inspector.sensor,
    ruleName: patch.telemetry?.ruleName ?? inspector.ruleName,
    matchedInput: patch.telemetry?.matchedInput ?? inspector.matchedInput,
    explanation: patch.telemetry?.explanation ?? inspector.explanation,
    mitigationHint: patch.telemetry?.mitigationHint ?? inspector.mitigationHint,
  };
}

function applyBranchPatch(
  branch: ScenarioBranch,
  patch: BranchEnPatch
): ScenarioBranch {
  const localizedNodeLabels: Partial<
    Record<TopologyNodeId, { name: string; address: string }>
  > = {};
  if (branch.nodeLabels) {
    for (const [nodeId, val] of Object.entries(branch.nodeLabels)) {
      if (!val) continue;
      localizedNodeLabels[nodeId as TopologyNodeId] = translateNodeLabel(
        val,
        patch.nodeLabels?.[nodeId]
      );
    }
  }

  return {
    ...branch,
    nodeLabels: branch.nodeLabels ? localizedNodeLabels : undefined,
    steps: branch.steps.map((step, idx) => {
      const sp = patch.steps[idx];
      if (!sp) return step;
      const nextNodeStates = step.nodeStates ? { ...step.nodeStates } : undefined;
      if (nextNodeStates && sp.nodeStates) {
        for (const [nodeId, badge] of Object.entries(sp.nodeStates)) {
          const id = nodeId as TopologyNodeId;
          if (nextNodeStates[id]) {
            nextNodeStates[id] = { ...nextNodeStates[id], badge };
          }
        }
      }
      return {
        ...step,
        title: sp.title,
        summary: sp.summary,
        detail: sp.detail,
        nodeStates: nextNodeStates,
        facts: sp.facts,
      };
    }),
    events: branch.events.map((ev) => {
      const ep = patch.events[ev.id];
      return {
        ...ev,
        packetLabel: ep?.packetLabel ?? ev.packetLabel,
        row: {
          ...ev.row,
          source: ep?.source ?? ev.row.source,
          destination: ep?.destination ?? ev.row.destination,
          info: ep?.info ?? ev.row.info,
          sizeLabel: ep?.sizeLabel ?? ev.row.sizeLabel,
        },
        inspector: applyInspectorPatch(ev.inspector, ep?.inspector),
      };
    }),
    outro: patch.outro,
  };
}

function applyFullTranslation(
  scenario: ScenarioDefinition,
  en: FullEnTranslation
): ScenarioDefinition {
  return {
    ...scenario,
    name: en.name ?? scenario.name,
    subtitle: en.subtitle,
    overview: {
      fullName: en.overview.fullName,
      description: en.overview.description,
      facts: en.overview.facts,
    },
    branches: {
      attack: applyBranchPatch(scenario.branches.attack, en.branches.attack),
      defend: applyBranchPatch(scenario.branches.defend, en.branches.defend),
    },
    mitigation:
      scenario.mitigation && en.mitigation
        ? {
            ...scenario.mitigation,
            title: en.mitigation.title,
            vulnerableSnippet:
              en.mitigation.vulnerableSnippet ??
              scenario.mitigation.vulnerableSnippet,
            secureSnippet:
              en.mitigation.secureSnippet ?? scenario.mitigation.secureSnippet,
            explanation: en.mitigation.explanation,
          }
        : scenario.mitigation,
  };
}

function applyCompactTranslation(
  scenario: ScenarioDefinition,
  en: CompactEnTranslation
): ScenarioDefinition {
  const atkBranch = scenario.branches.attack;
  const defBranch = scenario.branches.defend;

  const translateBranchNodes = (
    labels: ScenarioBranch["nodeLabels"]
  ): ScenarioBranch["nodeLabels"] => {
    if (!labels) return undefined;
    const out: ScenarioBranch["nodeLabels"] = {};
    for (const [nodeId, val] of Object.entries(labels)) {
      if (!val) continue;
      out[nodeId as TopologyNodeId] = translateNodeLabel(
        val,
        en.nodeNames?.[nodeId as TopologyNodeId]
      );
    }
    return out;
  };

  const atkNodes = translateBranchNodes(atkBranch.nodeLabels);
  const defNodes = translateBranchNodes(defBranch.nodeLabels);

  const atkTargetId = atkBranch.steps[1]?.focusNodes[0] ?? atkBranch.nodes[2];
  const atkBackendId = atkBranch.nodes.length > 3 ? atkBranch.nodes[3] : undefined;
  const atkFirstNodeId = atkBranch.nodes[0];
  const atkTargetName =
    (atkTargetId && atkNodes?.[atkTargetId]?.name) ?? "Target";
  const atkFirstName =
    (atkFirstNodeId && atkNodes?.[atkFirstNodeId]?.name) ?? "Attacker";

  const defGuardId = defBranch.nodes[1];
  const defTargetId = defBranch.nodes[2];

  const firstInspector = atkBranch.events[0]?.inspector;
  const localizedFirstInspector = applyInspectorPatch(
    firstInspector,
    firstInspector?.kind === "http"
      ? {
          seenOn: `${atkFirstName} → ${atkTargetName}`,
          highlights:
            en.attackFlow.httpHighlightLabel ||
            en.attackFlow.httpHighlightExplanation
              ? [
                  {
                    label:
                      en.attackFlow.httpHighlightLabel ??
                      firstInspector.highlights[0]?.label ??
                      "",
                    explanation:
                      en.attackFlow.httpHighlightExplanation ??
                      firstInspector.highlights[0]?.explanation ??
                      "",
                  },
                ]
              : undefined,
        }
      : undefined
  );

  return {
    ...scenario,
    name: en.name ?? scenario.name,
    subtitle: en.subtitle,
    overview: {
      fullName: en.fullName,
      description: en.description,
      facts: [
        { label: "Target", value: en.targetLabel },
        { label: "Reference", value: scenario.tags.join(" · ") },
        { label: "Mitigation", value: en.mitigationSummary },
      ],
    },
    mitigation: scenario.mitigation
      ? {
          ...scenario.mitigation,
          title: en.mitigation.title,
          vulnerableSnippet:
            en.mitigation.vulnerableSnippet ??
            scenario.mitigation.vulnerableSnippet,
          secureSnippet:
            en.mitigation.secureSnippet ?? scenario.mitigation.secureSnippet,
          explanation: en.mitigation.explanation,
        }
      : undefined,
    branches: {
      attack: {
        ...atkBranch,
        nodeLabels: atkNodes,
        steps: [
          {
            ...atkBranch.steps[0],
            title: en.attackFlow.step1Title,
            summary: en.attackFlow.step1Summary,
            detail: en.attackFlow.step1Detail,
            nodeStates: {
              ...atkBranch.steps[0]?.nodeStates,
              [atkFirstNodeId]: {
                badge: en.attackFlow.step1Badge,
                tone: "attacker",
              },
              ...(atkTargetId
                ? { [atkTargetId]: { badge: "PROCESSING", tone: "target" } }
                : {}),
            },
            facts: [
              {
                label: "Protocol",
                value: atkBranch.steps[0]?.facts[0]?.value ?? "HTTPS",
              },
              {
                label: "Target",
                value: atkBranch.steps[0]?.facts[1]?.value ?? "",
              },
            ],
          },
          {
            ...atkBranch.steps[1],
            title: en.attackFlow.step2Title,
            summary: en.attackFlow.step2Summary,
            detail: en.attackFlow.step2Detail,
            nodeStates: {
              ...atkBranch.steps[1]?.nodeStates,
              ...(atkTargetId
                ? {
                    [atkTargetId]: {
                      badge: en.attackFlow.step2Badge,
                      tone: "compromised",
                    },
                  }
                : {}),
              ...(atkBackendId
                ? {
                    [atkBackendId]: {
                      badge: "COMPROMISED",
                      tone: "compromised",
                    },
                  }
                : {}),
            },
            facts: [
              { label: "Status", value: "Exploit Succeeded" },
              { label: "Impact", value: en.attackFlow.outroTitle },
            ],
          },
        ],
        events: [
          {
            ...atkBranch.events[0],
            packetLabel: en.attackFlow.packet1Label,
            row: {
              ...atkBranch.events[0].row,
              info: en.attackFlow.packet1Info,
              sizeLabel:
                en.attackFlow.packet1Size ?? atkBranch.events[0].row.sizeLabel,
            },
            inspector: localizedFirstInspector,
          },
          {
            ...atkBranch.events[1],
            packetLabel: en.attackFlow.packet2Label,
            row: {
              ...atkBranch.events[1].row,
              info: en.attackFlow.packet2Info,
              sizeLabel:
                en.attackFlow.packet2Size ?? atkBranch.events[1].row.sizeLabel,
            },
          },
        ],
        outro: {
          title: en.attackFlow.outroTitle,
          subtitle: en.attackFlow.outroSubtitle,
          summary: en.attackFlow.outroSummary,
          facts: [
            { label: "Severity", value: scenario.severity.toUpperCase() },
            { label: "Reference", value: scenario.tags[0] ?? "Security" },
          ],
        },
      },
      defend: {
        ...defBranch,
        nodeLabels: defNodes,
        steps: [
          {
            ...defBranch.steps[0],
            title: en.defendFlow.stepTitle,
            summary: en.defendFlow.stepSummary,
            detail: en.defendFlow.stepDetail,
            nodeStates: {
              ...defBranch.steps[0]?.nodeStates,
              ...(defGuardId
                ? {
                    [defGuardId]: {
                      badge: en.defendFlow.guardBadge,
                      tone: "defense",
                    },
                  }
                : {}),
              ...(defTargetId
                ? {
                    [defTargetId]: { badge: "PROTECTED", tone: "defense" },
                  }
                : {}),
              siem: { badge: "SOC ALERT", tone: "defense" },
            },
            facts: [
              { label: "Sensor", value: en.defendFlow.sensor },
              {
                label: "Rule",
                value: defBranch.steps[0]?.facts[1]?.value ?? "",
              },
            ],
          },
        ],
        events: [
          {
            ...defBranch.events[0],
            packetLabel: en.attackFlow.packet1Label,
            row: {
              ...defBranch.events[0].row,
              info: en.attackFlow.packet1Info,
              sizeLabel:
                en.attackFlow.packet1Size ?? defBranch.events[0].row.sizeLabel,
            },
          },
          {
            ...defBranch.events[1],
            row: {
              ...defBranch.events[1].row,
              info: en.defendFlow.ruleName,
            },
            inspector: applyInspectorPatch(defBranch.events[1]?.inspector, {
              telemetry: {
                sensor: en.defendFlow.sensor,
                ruleName: en.defendFlow.ruleName,
                matchedInput: en.defendFlow.matchedInput,
                explanation: en.defendFlow.explanation,
                mitigationHint: en.defendFlow.mitigationHint,
              },
            }),
          },
          {
            ...defBranch.events[2],
            packetLabel: en.defendFlow.blockPacketLabel,
            row: {
              ...defBranch.events[2].row,
              info: en.defendFlow.blockInfo,
            },
          },
        ],
        outro: {
          title: en.defendFlow.outroTitle,
          subtitle: en.defendFlow.outroSubtitle,
          summary: en.defendFlow.outroSummary,
          facts: [
            { label: "Control", value: en.mitigationSummary },
            {
              label: "Rule ID",
              value: defBranch.outro.facts[1]?.value ?? "",
            },
          ],
        },
      },
    },
  };
}

export function localizeScenario(
  scenario: ScenarioDefinition,
  locale: LocaleMode
): ScenarioDefinition {
  if (locale === "id") return scenario;
  const fullEn = STANDALONE_EN[scenario.id];
  if (fullEn) return applyFullTranslation(scenario, fullEn);
  const compactEn = COMPACT_EN_MAP[scenario.id];
  if (compactEn) return applyCompactTranslation(scenario, compactEn);
  return scenario;
}

export function localizeScenarios(
  scenarios: readonly ScenarioDefinition[],
  locale: LocaleMode
): readonly ScenarioDefinition[] {
  if (locale === "id") return scenarios;
  return scenarios.map((scenario) => localizeScenario(scenario, locale));
}
