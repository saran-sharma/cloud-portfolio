import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { platformSteps } from "@/data/tools";

/** How the metrics platform works, from orchestration to dashboard. The whole card opens the case study. */
export const PlatformDiagram = () => (
  <Link className="pf-flow" to="/work/metrics-platform">
    <span className="pf-flow-head">How my metrics platform works <span>Case study <ArrowRight size={15} aria-hidden="true" /></span></span>
    <ol>
      {platformSteps.map(({ name, logo, text, layers }) => (
        <li key={name}>
          <img src={logo} alt="" width={28} height={28} />
          <span><strong>{name}</strong> <small>{text}</small></span>
          {layers && <span className="pf-flow-layers">{layers.map((layer) => <span key={layer} className={`is-${layer.toLowerCase()}`}>{layer} </span>)}</span>}
        </li>
      ))}
    </ol>
  </Link>
);
