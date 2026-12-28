/**
 * Polymorphic inspector payload schemas.
 * Supports low-level wire frames (Hex/ASCII), HTTP/AppSec payloads,
 * and Blue-Team SIEM/WAF detection telemetry.
 */

export type ColorTone =
  | "blue"
  | "green"
  | "amber"
  | "red"
  | "violet"
  | "grey";

export interface WireLayer {
  id: string;
  name: string;
  summary?: string;
  tone: ColorTone;
  /** Inclusive byte offset */
  from: number;
  /** Exclusive byte offset */
  to: number;
}

export interface WireField {
  layerId: string;
  name: string;
  value: string;
  note?: string;
  from: number;
  to: number;
  depth?: 0 | 1 | 2;
  /** Marks synthetic illustrative values (e.g. MACs, ephemeral ports) */
  isExample?: boolean;
  isMono?: boolean;
}

export interface WireHexPayload {
  kind: "wire";
  seenOn: string;
  /** null renders as "··" for opaque/encrypted/random bytes */
  bytes: Array<number | null>;
  layers: WireLayer[];
  fields: WireField[];
}

export interface HighlightSpan {
  start: number;
  end: number;
  label: string;
  tone: "danger" | "warning" | "safe" | "info";
  explanation: string;
}

export interface HttpDecodedEntry {
  key: string;
  value: string;
  note?: string;
  tone?: ColorTone;
}

export interface HttpPayload {
  kind: "http";
  seenOn: string;
  direction: "request" | "response";
  rawHead: string;
  rawBody?: string;
  highlights: HighlightSpan[];
  decodedSections?: Array<{
    title: string;
    entries: HttpDecodedEntry[];
  }>;
}

export interface TelemetryPayload {
  kind: "telemetry";
  sensor: string;
  action: "ALLOW" | "ALERT" | "BLOCK";
  severity: "low" | "medium" | "high" | "critical";
  ruleId: string;
  ruleName: string;
  matchedInput: string;
  explanation: string;
  mitigationHint?: string;
}

export type InspectorPayload =
  | WireHexPayload
  | HttpPayload
  | TelemetryPayload;
