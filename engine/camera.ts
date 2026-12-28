import { CANVAS_HEIGHT, CANVAS_WIDTH, TOPOLOGY_NODES } from "@/data/topology/nodes";
import type { TopologyNodeId, ViewBoxRect } from "@/types/topology";

const DEFAULT_PADDING = 56;
const MIN_CAMERA_WIDTH = 440;
const MAX_LABEL_SCALE = 1.65;

export function easeCubicInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Computes a fitted SVG viewBox around the target nodes while preserving
 * the stage container aspect ratio and reserving top-left clearance for controls.
 */
export function computeFocusViewBox(
  focusNodes: TopologyNodeId[],
  availableNodes: TopologyNodeId[],
  stageWidth: number,
  stageHeight: number,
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
    const halfW = meta.bounds.width / 2;
    const halfH = meta.bounds.height / 2;
    minX = Math.min(minX, meta.position.x - halfW);
    minY = Math.min(minY, meta.position.y - halfH);
    maxX = Math.max(maxX, meta.position.x + halfW);
    maxY = Math.max(maxY, meta.position.y + halfH);
  }

  // Reserve extra top headroom so floating Network/Sequence & Attack/Defend controls do not overlap
  const boxX = minX - padding;
  const boxY = minY - padding - 26;
  const boxW = Math.max(maxX - minX + padding * 2, MIN_CAMERA_WIDTH);
  const boxH = maxY - minY + padding * 2 + 34;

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
  const k = easeCubicInOut(Math.min(1, Math.max(0, progress)));
  return {
    x: from.x + (to.x - from.x) * k,
    y: from.y + (to.y - from.y) * k,
    width: from.width + (to.width - from.width) * k,
    height: from.height + (to.height - from.height) * k,
  };
}

/**
 * Inverse scale factor for SVG node labels so typography stays legible
 * when the camera zooms in tightly on 1-2 nodes.
 */
export function computeInverseLabelScale(viewBoxWidth: number): number {
  if (viewBoxWidth <= 0) return 1;
  const ratio = CANVAS_WIDTH / viewBoxWidth;
  return Math.min(MAX_LABEL_SCALE, Math.max(0.85, 1 / Math.sqrt(Math.max(ratio, 0.5))));
}

export function formatViewBox(rect: ViewBoxRect): string {
  return `${rect.x.toFixed(2)} ${rect.y.toFixed(2)} ${rect.width.toFixed(2)} ${rect.height.toFixed(2)}`;
}
