import { CANVAS_HEIGHT, CANVAS_WIDTH, TOPOLOGY_NODES } from "@/data/topology/nodes";
import type { TopologyNodeId, ViewBoxRect } from "@/types/topology";

const DEFAULT_PADDING = 36;
const MIN_CAMERA_WIDTH = 290;
const MAX_LABEL_SCALE = 1.38;

/**
 * Kurva ease-in-out mulus (sinusoidal-cubic) agar kamera mulai halus,
 * bergerak presisi, dan mendarat lembut tanpa hentakan.
 */
export function easeCamera(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

/**
 * Menghitung target SVG viewBox dengan batas visual aktual ikon (skala 1.52x)
 * plus label di bawahnya sehingga perangkat selalu persis & utuh di area kanvas
 * (tidak terpotong pill atas maupun dock kontrol bawah).
 */
export function computeFocusViewBox(
  focusNodes: TopologyNodeId[],
  availableNodes: TopologyNodeId[],
  stageWidth: number,
  stageHeight: number,
  isTightFocus = false,
  padding = DEFAULT_PADDING,
  nodePositions?: Partial<Record<TopologyNodeId, { x: number; y: number }>>
): ViewBoxRect {
  const safeW = Math.max(stageWidth, 1);
  const safeH = Math.max(stageHeight, 1);

  const active = focusNodes.filter((id) => availableNodes.includes(id));
  const targets = active.length > 0 ? active : availableNodes;

  if (targets.length === 0) {
    return { x: 0, y: 0, width: CANVAS_WIDTH, height: CANVAS_HEIGHT };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const id of targets) {
    const meta = TOPOLOGY_NODES[id];
    const pos = nodePositions?.[id] ?? meta.position;
    // Jangkauan visual aktual: lebar ikon 1.52x (±84), puncak atas menara/laptop (-124), dasar label+badge (+116)
    const halfW = isTightFocus ? 84 : Math.max(meta.bounds.width / 2, 86);
    const reachTop = isTightFocus ? 124 : Math.max(meta.bounds.height / 2 + 22, 122);
    const reachBottom = isTightFocus ? 116 : Math.max(meta.bounds.height / 2 + 16, 114);

    minX = Math.min(minX, pos.x - halfW);
    minY = Math.min(minY, pos.y - reachTop);
    maxX = Math.max(maxX, pos.x + halfW);
    maxY = Math.max(maxY, pos.y + reachBottom);
  }

  const effectivePad = isTightFocus ? 24 : padding;
  // Ruang bebas proporsional untuk pill mengambang di atas & dock playback di bawah
  const extraTop = isTightFocus ? 34 : 34;
  const extraBottom = isTightFocus ? 42 : 42;

  const centerX = (minX + maxX) / 2;
  const rawW = maxX - minX + effectivePad * 2;
  const boxW = Math.max(rawW, MIN_CAMERA_WIDTH);
  const boxX = centerX - boxW / 2;
  const boxY = minY - effectivePad - extraTop;
  const boxH = maxY - minY + effectivePad * 2 + extraTop + extraBottom;

  const scale = Math.min(safeW / boxW, safeH / boxH);
  const viewW = safeW / scale;
  const viewH = safeH / scale;

  return {
    x: boxX + boxW / 2 - viewW / 2,
    y: boxY + boxH / 2 - viewH / 2,
    width: viewW,
    height: viewH,
  };
}

export function interpolateViewBox(
  from: ViewBoxRect,
  to: ViewBoxRect,
  progress: number
): ViewBoxRect {
  const k = easeCamera(progress);
  return {
    x: from.x + (to.x - from.x) * k,
    y: from.y + (to.y - from.y) * k,
    width: from.width + (to.width - from.width) * k,
    height: from.height + (to.height - from.height) * k,
  };
}

export function computeInverseLabelScale(viewBoxWidth: number): number {
  if (viewBoxWidth <= 0) return 1;
  const ratio = CANVAS_WIDTH / viewBoxWidth;
  return Math.min(MAX_LABEL_SCALE, Math.max(0.82, 1 / Math.sqrt(Math.max(ratio, 0.5))));
}

export function formatViewBox(rect: ViewBoxRect): string {
  return `${rect.x.toFixed(2)} ${rect.y.toFixed(2)} ${rect.width.toFixed(2)} ${rect.height.toFixed(2)}`;
}
