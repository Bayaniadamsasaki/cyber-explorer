import { CANVAS_HEIGHT, CANVAS_WIDTH, TOPOLOGY_NODES } from "@/data/topology/nodes";
import type { TopologyNodeId, ViewBoxRect } from "@/types/topology";

const DEFAULT_PADDING = 38;
const MIN_CAMERA_WIDTH = 225;
const MAX_LABEL_SCALE = 1.45;

/**
 * Snappy ease-out curve with subtle kinetic settle so zoom-in/zoom-out feels lively.
 */
export function easeCamera(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}

/**
 * Menghitung target SVG viewBox secara dinamis agar saat simulasi berjalan
 * kamera zoom-in tajam ke node/segmen aktif, dan zoom-out lega saat jeda/selesai.
 */
export function computeFocusViewBox(
  focusNodes: TopologyNodeId[],
  availableNodes: TopologyNodeId[],
  stageWidth: number,
  stageHeight: number,
  isTightFocus = false,
  padding = DEFAULT_PADDING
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
    const halfW = isTightFocus ? 52 : meta.bounds.width / 2;
    const halfH = isTightFocus ? 50 : meta.bounds.height / 2;
    minX = Math.min(minX, meta.position.x - halfW);
    minY = Math.min(minY, meta.position.y - halfH);
    maxX = Math.max(maxX, meta.position.x + halfW);
    maxY = Math.max(maxY, meta.position.y + halfH);
  }

  const effectivePad = isTightFocus ? 20 : padding;
  const extraTop = isTightFocus ? 26 : 28;
  const extraBottom = isTightFocus ? 52 : 46;

  const boxX = minX - effectivePad;
  const boxY = minY - effectivePad - extraTop;
  const boxW = Math.max(maxX - minX + effectivePad * 2, MIN_CAMERA_WIDTH);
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
