export function parseMac(mac: string): number[] {
  return mac.split(":").map((part) => Number.parseInt(part, 16) & 0xff);
}

export function parseIpv4(ip: string): number[] {
  return ip.split(".").map((part) => Number.parseInt(part, 10) & 0xff);
}

export function uint16Bytes(value: number): [number, number] {
  return [(value >> 8) & 0xff, value & 0xff];
}
