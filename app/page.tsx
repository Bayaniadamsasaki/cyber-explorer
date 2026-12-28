import { CyberExplorerShell } from "@/components/shell/CyberExplorerShell";
import { SCENARIOS } from "@/data/scenarios";

export default function HomePage() {
  return <CyberExplorerShell scenarios={SCENARIOS} />;
}
