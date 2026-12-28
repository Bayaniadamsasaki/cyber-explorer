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
 * Koordinat topologi kompak dengan jarak seimbang untuk ikon berdiameter 1.38x
 * sehingga kabel tetap pendek, perangkat tampak besar, dan label tidak bertabrakan.
 */
export const TOPOLOGY_NODES: Record<TopologyNodeId, TopologyNodeMeta> = {
  attacker: {
    id: "attacker",
    defaultLabel: "Penyerang",
    defaultAddress: "198.51.100.44",
    position: { x: 225, y: 355 },
    bounds: { width: 175, height: 175 },
    iconKind: "attacker",
  },
  "victim-browser": {
    id: "victim-browser",
    defaultLabel: "Browser Korban",
    defaultAddress: "192.0.2.15",
    position: { x: 225, y: 185 },
    bounds: { width: 175, height: 175 },
    iconKind: "victim-browser",
  },
  router: {
    id: "router",
    defaultLabel: "Router Tepi",
    defaultAddress: "192.0.2.1",
    position: { x: 355, y: 305 },
    bounds: { width: 170, height: 165 },
    iconKind: "router",
  },
  internet: {
    id: "internet",
    defaultLabel: "Internet",
    defaultAddress: "Jalur Publik",
    position: { x: 425, y: 420 },
    bounds: { width: 180, height: 165 },
    iconKind: "internet",
  },
  waf: {
    id: "waf",
    defaultLabel: "WAF / Proxy",
    defaultAddress: "203.0.113.5",
    position: { x: 465, y: 245 },
    bounds: { width: 175, height: 175 },
    iconKind: "waf",
  },
  "web-server": {
    id: "web-server",
    defaultLabel: "Aplikasi Web",
    defaultAddress: "203.0.113.10",
    position: { x: 590, y: 175 },
    bounds: { width: 185, height: 190 },
    iconKind: "web-server",
  },
  "app-server": {
    id: "app-server",
    defaultLabel: "API Internal",
    defaultAddress: "10.0.10.20",
    position: { x: 735, y: 265 },
    bounds: { width: 175, height: 175 },
    iconKind: "app-server",
  },
  database: {
    id: "database",
    defaultLabel: "Basis Data",
    defaultAddress: "10.0.20.30",
    position: { x: 735, y: 430 },
    bounds: { width: 170, height: 175 },
    iconKind: "database",
  },
  "cloud-imds": {
    id: "cloud-imds",
    defaultLabel: "Cloud IMDS",
    defaultAddress: "169.254.169.254",
    position: { x: 740, y: 115 },
    bounds: { width: 175, height: 165 },
    iconKind: "cloud-imds",
  },
  dns: {
    id: "dns",
    defaultLabel: "Resolver DNS",
    defaultAddress: "198.51.100.53",
    position: { x: 455, y: 105 },
    bounds: { width: 170, height: 165 },
    iconKind: "dns",
  },
  "domain-controller": {
    id: "domain-controller",
    defaultLabel: "Domain Controller",
    defaultAddress: "10.0.0.10",
    position: { x: 585, y: 330 },
    bounds: { width: 185, height: 185 },
    iconKind: "domain-controller",
  },
  siem: {
    id: "siem",
    defaultLabel: "SIEM / SOC",
    defaultAddress: "10.0.99.50",
    position: { x: 585, y: 495 },
    bounds: { width: 185, height: 175 },
    iconKind: "siem",
  },
  "c2-server": {
    id: "c2-server",
    defaultLabel: "Server C2",
    defaultAddress: "198.51.100.99",
    position: { x: 320, y: 100 },
    bounds: { width: 170, height: 165 },
    iconKind: "c2-server",
  },
};
