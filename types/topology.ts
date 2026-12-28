/**
 * Core isometric topology types for Cyber Explorer.
 * All scenarios share one logical SVG coordinate system (1200x720)
 * so camera framing and transitions behave consistently across lessons.
 */

export type TopologyNodeId =
  | "attacker"
  | "victim-browser"
  | "router"
  | "internet"
  | "waf"
  | "web-server"
  | "app-server"
  | "database"
  | "cloud-imds"
  | "dns"
  | "domain-controller"
  | "siem"
  | "c2-server";

export type NodeSemanticTone =
  | "neutral"
  | "attacker"
  | "target"
  | "defense"
  | "compromised";

export type LinkKey = `${TopologyNodeId}-${TopologyNodeId}`;

export interface TopologyNodeMeta {
  id: TopologyNodeId;
  defaultLabel: string;
  /** RFC 5737 / RFC 1918 documentation-safe address */
  defaultAddress: string;
  /** Center position inside the 1200x720 logical SVG canvas */
  position: { x: number; y: number };
  /** Logical bounding box used by camera auto-framing */
  bounds: { width: number; height: number };
  iconKind: TopologyNodeId;
}

export interface ViewBoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
