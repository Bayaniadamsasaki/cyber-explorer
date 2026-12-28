import type { KillChainPhase, SecurityCategory } from "@/types/scenario";
import type { TopologyNodeId, TopologyNodeMeta } from "@/types/topology";

export const CANVAS_WIDTH = 920;
export const CANVAS_HEIGHT = 560;

export const KILL_CHAIN_PHASES: ReadonlyArray<{
  phase: KillChainPhase;
  short: string;
  name: string;
}> = [
  { phase: 1, short: "INT", name: "Pengintaian" },
  { phase: 2, short: "SNJ", name: "Persenjataan" },
  { phase: 3, short: "AKS", name: "Akses Awal" },
  { phase: 4, short: "EKS", name: "Eksekusi" },
  { phase: 5, short: "PRV", name: "Eskalasi Hak" },
  { phase: 6, short: "LAT", name: "Gerak Lateral / C2" },
  { phase: 7, short: "DMP", name: "Eksfiltrasi & Dampak" },
];

export const CATEGORY_LABELS: Record<SecurityCategory, string> = {
  web: "WEB / APPSEC",
  network: "JARINGAN",
  auth: "AUTH & IAM",
  cloud: "CLOUD / INFRA",
  defense: "PERTAHANAN",
};

/**
 * Koordinat topologi yang lebih rapat (~145-195px antar hop bersebelahan)
 * sehingga kabel tidak terlalu panjang dan perangkat terlihat besar & detail.
 */
export const TOPOLOGY_NODES: Record<TopologyNodeId, TopologyNodeMeta> = {
  attacker: {
    id: "attacker",
    defaultLabel: "Penyerang",
    defaultAddress: "198.51.100.44",
    position: { x: 245, y: 345 },
    bounds: { width: 130, height: 120 },
    iconKind: "attacker",
  },
  "victim-browser": {
    id: "victim-browser",
    defaultLabel: "Browser Korban",
    defaultAddress: "192.0.2.15",
    position: { x: 245, y: 195 },
    bounds: { width: 130, height: 120 },
    iconKind: "victim-browser",
  },
  router: {
    id: "router",
    defaultLabel: "Router Tepi",
    defaultAddress: "192.0.2.1",
    position: { x: 385, y: 290 },
    bounds: { width: 120, height: 110 },
    iconKind: "router",
  },
  internet: {
    id: "internet",
    defaultLabel: "Internet",
    defaultAddress: "Jalur Publik",
    position: { x: 430, y: 390 },
    bounds: { width: 135, height: 110 },
    iconKind: "internet",
  },
  waf: {
    id: "waf",
    defaultLabel: "WAF / Proxy",
    defaultAddress: "203.0.113.5",
    position: { x: 450, y: 250 },
    bounds: { width: 125, height: 120 },
    iconKind: "waf",
  },
  "web-server": {
    id: "web-server",
    defaultLabel: "Aplikasi Web",
    defaultAddress: "203.0.113.10",
    position: { x: 575, y: 195 },
    bounds: { width: 130, height: 125 },
    iconKind: "web-server",
  },
  "app-server": {
    id: "app-server",
    defaultLabel: "API Internal",
    defaultAddress: "10.0.10.20",
    position: { x: 705, y: 260 },
    bounds: { width: 130, height: 120 },
    iconKind: "app-server",
  },
  database: {
    id: "database",
    defaultLabel: "Basis Data",
    defaultAddress: "10.0.20.30",
    position: { x: 715, y: 395 },
    bounds: { width: 125, height: 120 },
    iconKind: "database",
  },
  "cloud-imds": {
    id: "cloud-imds",
    defaultLabel: "Cloud IMDS",
    defaultAddress: "169.254.169.254",
    position: { x: 715, y: 145 },
    bounds: { width: 130, height: 115 },
    iconKind: "cloud-imds",
  },
  dns: {
    id: "dns",
    defaultLabel: "Resolver DNS",
    defaultAddress: "198.51.100.53",
    position: { x: 445, y: 145 },
    bounds: { width: 125, height: 115 },
    iconKind: "dns",
  },
  "domain-controller": {
    id: "domain-controller",
    defaultLabel: "Domain Controller",
    defaultAddress: "10.0.0.10",
    position: { x: 575, y: 335 },
    bounds: { width: 130, height: 125 },
    iconKind: "domain-controller",
  },
  siem: {
    id: "siem",
    defaultLabel: "SIEM / SOC",
    defaultAddress: "10.0.99.50",
    position: { x: 575, y: 445 },
    bounds: { width: 130, height: 115 },
    iconKind: "siem",
  },
  "c2-server": {
    id: "c2-server",
    defaultLabel: "Server C2",
    defaultAddress: "198.51.100.99",
    position: { x: 330, y: 120 },
    bounds: { width: 125, height: 115 },
    iconKind: "c2-server",
  },
};
