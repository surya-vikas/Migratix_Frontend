import { ArrowRight, GitBranch } from "lucide-react";
import type { PipelineAnalysis } from "../types/pipeline";
import { EmptyState } from "./WorkspaceUI";

export type TaskGraphData = Omit<PipelineAnalysis["graph"], "mermaid">;

export function TaskGraph({ graph }: { graph: TaskGraphData }) {
  const upstream = new Map<string, string[]>();
  for (const edge of graph.edges) {
    const values = upstream.get(edge.downstream) ?? [];
    values.push(edge.upstream);
    upstream.set(edge.downstream, values);
  }
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));

  return (
    <div className="analysis-section">
      {graph.cycle.length > 0 && (
        <p className="notice analysis-error" role="status">
          Dependency cycle: {graph.cycle.join(" → ")}
        </p>
      )}
      {graph.stages.length > 0 ? (
        <div
          className="graph-scroll"
          role="region"
          aria-label="Dependency graph by execution stage"
          tabIndex={0}
        >
          <ol className="graph-stages">
            {graph.stages.map((stage, index) => (
              <li className="graph-stage" key={index}>
                <span className="stage-label">Stage {index + 1}</span>
                {stage.map((id) => {
                  const node = byId.get(id);
                  const dependencies = upstream.get(id);
                  return (
                    <article key={id} className="graph-node">
                      <div>
                        <GitBranch size={17} aria-hidden="true" />
                        <strong>{id}</strong>
                      </div>
                      <small>{node?.operator}</small>
                      {dependencies && (
                        <p>
                          <span>Depends on</span>
                          {dependencies.map((parent) => (
                            <span className="dependency-name" key={parent}>
                              {parent}
                            </span>
                          ))}
                        </p>
                      )}
                    </article>
                  );
                })}
              </li>
            ))}
          </ol>
        </div>
      ) : graph.nodes.length ? (
        <ul className="graph-connections" aria-label="Detected dependencies">
          {graph.edges.map(({ upstream: source, downstream: target }) => (
            <li key={`${source}/${target}`}>
              <code>{source}</code>
              <ArrowRight size={15} aria-label="to" />
              <code>{target}</code>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No static tasks found"
          message="Review the parser diagnostics for unresolved workflow structure."
        />
      )}
      {graph.execution_order.length > 0 && (
        <p className="analysis-note">
          <strong>Topological order</strong> {graph.execution_order.join(" → ")}
        </p>
      )}
    </div>
  );
}
