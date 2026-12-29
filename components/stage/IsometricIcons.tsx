import { IsoWafShield, IsoSiemConsole } from "@/components/stage/icons/DefenseIcons";
import { IsoCloud, IsoDatabase } from "@/components/stage/icons/InfraNodes";
import { IsoLaptop } from "@/components/stage/icons/IsoLaptop";
import { IsoRouter, IsoServerTower } from "@/components/stage/icons/ServerIcons";
import type { TopologyNodeId } from "@/types/topology";

export function renderIsometricNodeIcon(id: TopologyNodeId, accent: string) {
  switch (id) {
    case "attacker":
      return <IsoLaptop accent={accent} variant="attacker" />;
    case "victim-browser":
      return <IsoLaptop accent={accent} variant="victim" />;
    case "database":
      return <IsoDatabase accent={accent} />;
    case "internet":
      return <IsoCloud accent={accent} />;
    case "cloud-imds":
      return <IsoCloud accent={accent} hasKey />;
    case "waf":
      return <IsoWafShield accent={accent} />;
    case "router":
      return <IsoRouter accent={accent} />;
    case "siem":
      return <IsoSiemConsole accent={accent} />;
    case "web-server":
      return <IsoServerTower accent={accent} emblem="web" />;
    case "app-server":
      return <IsoServerTower accent={accent} emblem="api" />;
    case "dns":
      return <IsoServerTower accent={accent} emblem="dns" />;
    case "domain-controller":
      return <IsoServerTower accent={accent} emblem="ad" />;
    case "c2-server":
      return <IsoServerTower accent={accent} emblem="c2" />;
  }
}
