import type { KillChainPhase, SecurityCategory } from "@/types/scenario";
import type { TopologyNodeId, TopologyNodeMeta } from "@/types/topology";

export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 720;

export const KILL_CHAIN_PHASES: ReadonlyArray<{
  phase: KillChainPhase;
  short: string;
  name: string;
}> = [
  { phase: 1, short: "REC", name: "Reconnaissance" },
  { phase: 2, short: "WPN", name: "Weaponization" },
  { phase: 3, short: "INI", name: "Initial Access" },
  { phase: 4, short: "EXE", name: "Execution" },
  { phase: 5, short: "PRI", name: "Privilege Escalation" },
  { phase: 6, short: "LAT", name: "Lateral / C2" },
  { phase: 7, short: "EXF", name: "Exfiltration & Impact" },
];

export const CATEGORY_LABELS: Record<SecurityCategory, string> = {
  web: "WEB / APPSEC",
  network: "NETWORK",
  auth: "AUTH & IAM",
  cloud: "CLOUD / INFRA",
  defense: "DEFENSE",
};

/**
 * Shared isometric layout coordinates inside the 1200x720 SVG stage.
 * Nodes sit along clean isometric diagonals so packet pulses align naturally.
 */
export const TOPOLOGY_NODES: Record<TopologyNodeId, TopologyNodeMeta> = {
  attacker: {
    id: "attacker",
    defaultLabel: "Attacker",
    defaultAddress: "198.51.100.44",
    position: { x: 185, y: 470 },
    bounds: { width: 170, height: 150 },
    iconKind: "attacker",
  },
  "victim-browser": {
    id: "victim-browser",
    defaultLabel: "Victim Browser",
    defaultAddress: "192.0.2.15",
    position: { x: 185, y: 245 },
    bounds: { width: 170, height: 145 },
    iconKind: "victim-browser",
  },
  router: {
    id: "router",
    defaultLabel: "Edge Router",
    defaultAddress: "192.0.2.1",
    position: { x: 405, y: 420 },
    bounds: { width: 150, height: 135 },
    iconKind: "router",
  },
  internet: {
    id: "internet",
    defaultLabel: "Internet",
    defaultAddress: "Public Transit",
    position: { x: 515, y: 575 },
    bounds: { width: 180, height: 135 },
    iconKind: "internet",
  },
  waf: {
    id: "waf",
    defaultLabel: "WAF / Proxy",
    defaultAddress: "203.0.113.5",
    position: { x: 585, y: 315 },
    bounds: { width: 155, height: 145 },
    iconKind: "waf",
  },
  "web-server": {
    id: "web-server",
    defaultLabel: "Web App",
    defaultAddress: "203.0.113.10",
    position: { x: 765, y: 215 },
    bounds: { width: 165, height: 160 },
    iconKind: "web-server",
  },
  "app-server": {
    id: "app-server",
    defaultLabel: "Internal API",
    defaultAddress: "10.0.10.20",
    position: { x: 965, y: 315 },
    bounds: { width: 160, height: 150 },
    iconKind: "app-server",
  },
  database: {
    id: "database",
    defaultLabel: "Database",
    defaultAddress: "10.0.20.30",
    position: { x: 1010, y: 505 },
    bounds: { width: 155, height: 150 },
    iconKind: "database",
  },
  "cloud-imds": {
    id: "cloud-imds",
    defaultLabel: "Cloud IMDS",
    defaultAddress: "169.254.169.254",
    position: { x: 970, y: 140 },
    bounds: { width: 165, height: 145 },
    iconKind: "cloud-imds",
  },
  dns: {
    id: "dns",
    defaultLabel: "DNS Resolver",
    defaultAddress: "198.51.100.53",
    position: { x: 585, y: 135 },
    bounds: { width: 150, height: 140 },
    iconKind: "dns",
  },
  "domain-controller": {
    id: "domain-controller",
    defaultLabel: "Domain Controller",
    defaultAddress: "10.0.0.10",
    position: { x: 780, y: 465 },
    bounds: { width: 165, height: 155 },
    iconKind: "domain-controller",
  },
  siem: {
    id: "siem",
    defaultLabel: "SIEM / SOC",
    defaultAddress: "10.0.99.50",
    position: { x: 785, y: 605 },
    bounds: { width: 165, height: 140 },
    iconKind: "siem",
  },
  "c2-server": {
    id: "c2-server",
    defaultLabel: "C2 Listener",
    defaultAddress: "198.51.100.99",
    position: { x: 350, y: 135 },
    bounds: { width: 160, height: 140 },
    iconKind: "c2-server",
  },
};
