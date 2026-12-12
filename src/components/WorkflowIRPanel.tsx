import { Download, GitBranch } from "lucide-react";
import { useCallback, useState } from "react";
import { useResource } from "../hooks/useResource";
import { loadWorkflowIR } from "../services/api";
import { downloadJson } from "../services/download";
import type {
  IRDataset,
  IROperation,
  SourceReference,
  WorkflowIR,
} from "../types/ir";
import { EmptyState } from "./WorkspaceUI";
import { TaskGraph, type TaskGraphData } from "./TaskGraph";

export function graphFromIR(ir: WorkflowIR): TaskGraphData {
  const nodes = ir.tasks.map((task) => ({
    id: task.id,
    group: task.group,
    operator: task.execution.kind,
  }));
  const incoming = new Map(nodes.map(({ id }) => [id, 0]));
  const outgoing = new Map(nodes.map(({ id }) => [id, [] as string[]]));
  for (const { upstream, downstream } of ir.dependencies) {
    incoming.set(downstream, (incoming.get(downstream) ?? 0) + 1);
    outgoing.get(upstream)?.push(downstream);
  }
  const stages: string[][] = [];
  let ready = nodes
    .filter(({ id }) => incoming.get(id) === 0)
    .map(({ id }) => id);
  while (ready.length) {
    stages.push(ready);
    const next: string[] = [];
    for (const id of ready) {
      for (const dependent of outgoing.get(id) ?? []) {
        const remaining = (incoming.get(dependent) ?? 0) - 1;
        incoming.set(dependent, remaining);
        if (remaining === 0) next.push(dependent);
      }
    }
    ready = next;
  }
  return {
    nodes,
    edges: ir.dependencies,
    stages,
    execution_order: stages.flat(),
    cycle: [],
  };
}

function sourceLabel(source: SourceReference) {
  return source.line === null ? source.file : `${source.file}:${source.line}`;
}

function typeLabel(type: NonNullable<IROperation["output"]["data_type"]>) {
  if (type.kind === "decimal")
    return `decimal(${type.precision}, ${type.scale})`;
  return type.kind === "unknown"
    ? type.source_name || "Unknown type"
    : type.kind;
}

function DatasetList({ datasets }: { datasets: IRDataset[] }) {
  const external = datasets.filter(
    (dataset) => dataset.role !== "intermediate",
  );
  return (
    <section className="ir-datasets">
      <h3>Input and output datasets</h3>
      {external.length ? (
        <ul>
          {external.map((dataset) => (
            <li key={dataset.id}>
              <div>
                <span className="format-label">
                  {dataset.role} · {dataset.format}
                </span>
                <small>{sourceLabel(dataset.source)}</small>
              </div>
              <code>
                {dataset.paths.join(", ") ||
                  dataset.path_expression ||
                  "Location unresolved"}
              </code>
              {dataset.fields?.length ? (
                <p>
                  {dataset.fields
                    .map(
                      (field) => `${field.name}: ${typeLabel(field.data_type)}`,
                    )
                    .join(", ")}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="analysis-note">No external datasets were resolved.</p>
      )}
    </section>
  );
}

function OperationList({ operations }: { operations: IROperation[] }) {
  if (!operations.length)
    return (
      <p className="analysis-note">
        This task has no normalized transformation operations.
      </p>
    );
  return (
    <ol className="ir-operations">
      {operations.map((operation) => (
        <li key={operation.id}>
          <div className="ir-op-heading">
            <strong>{operation.kind.replaceAll("_", " ")}</strong>
            <small>
              {sourceLabel(operation.source)}
              {operation.source_callable && ` · ${operation.source_callable}()`}
            </small>
          </div>
          <pre>
            <code>{operation.expression}</code>
          </pre>
          <dl className="ir-ports">
            <div>
              <dt>Inputs</dt>
              <dd>
                {operation.inputs.length
                  ? operation.inputs.map((input, index) => (
                      <code key={index}>
                        {input.ref || input.text || "Unresolved dataset"}
                        {input.kind === "unresolved_dataset" && input.text
                          ? " (unresolved)"
                          : ""}
                      </code>
                    ))
                  : "None"}
              </dd>
            </div>
            <div>
              <dt>Output</dt>
              <dd>
                <code>
                  {operation.output.ref}
                  {operation.output.data_type
                    ? ` · ${typeLabel(operation.output.data_type)}`
                    : ""}
                </code>
              </dd>
            </div>
          </dl>
        </li>
      ))}
    </ol>
  );
}

export function IRDetails({ ir }: { ir: WorkflowIR }) {
  const [selectedId, setSelectedId] = useState(
    ir.tasks.find((task) => task.operations.length)?.id || ir.tasks[0]?.id,
  );
  const task = ir.tasks.find((item) => item.id === selectedId);
  const dependencies = ir.dependencies.filter(
    (edge) => edge.downstream === task?.id,
  );

  return (
    <>
      <dl className="analysis-metadata ir-metadata">
        <div>
          <dt>IR version</dt>
          <dd>{ir.ir_version}</dd>
        </div>
        <div>
          <dt>Pipeline</dt>
          <dd>{ir.pipeline.id}</dd>
        </div>
        <div>
          <dt>Original source</dt>
          <dd>{sourceLabel(ir.pipeline.source)}</dd>
        </div>
      </dl>
      <div className="ir-workspace">
        <nav className="ir-task-list" aria-label="IR tasks">
          {ir.tasks.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === selectedId}
              onClick={() => setSelectedId(item.id)}
            >
              <GitBranch size={16} aria-hidden="true" />
              <span>{item.id}</span>
              <small>{item.operations.length}</small>
            </button>
          ))}
        </nav>
        {task ? (
          <section className="ir-task-details">
            <h3>{task.id}</h3>
            <p className="analysis-note">
              {task.execution.kind} · {task.execution.source_operator} ·{" "}
              {sourceLabel(task.source)}
            </p>
            <p className="analysis-note">
              <strong>Depends on</strong>{" "}
              {dependencies.map((edge) => edge.upstream).join(", ") || "None"}
            </p>
            <dl className="ir-execution">
              {task.execution.retry_limit !== null && (
                <div>
                  <dt>Retries</dt>
                  <dd>{task.execution.retry_limit}</dd>
                </div>
              )}
              {task.execution.priority !== null && (
                <div>
                  <dt>Priority</dt>
                  <dd>{task.execution.priority}</dd>
                </div>
              )}
              {task.execution.queue !== null && (
                <div>
                  <dt>Queue</dt>
                  <dd>{task.execution.queue}</dd>
                </div>
              )}
              {task.execution.timeout_expression !== null && (
                <div>
                  <dt>Timeout expression</dt>
                  <dd>{task.execution.timeout_expression}</dd>
                </div>
              )}
            </dl>
            <OperationList operations={task.operations} />
          </section>
        ) : (
          <EmptyState
            title="No IR tasks"
            message="The source did not expose any statically recognized tasks."
          />
        )}
      </div>
      <DatasetList datasets={ir.datasets} />
    </>
  );
}

export function WorkflowIRPanel({
  id,
  filename,
}: {
  id: string;
  filename: string;
}) {
  const [revision, setRevision] = useState(0);
  const [view, setView] = useState<"graph" | "details" | "issues" | "json">(
    "details",
  );
  const load = useCallback(
    (signal: AbortSignal) => loadWorkflowIR(id, signal),
    [id],
  );
  const resource = useResource(load, revision);

  if (resource.state === "loading")
    return (
      <p className="loading-text" role="status">
        Validating workflow IR…
      </p>
    );
  if (resource.state === "error")
    return (
      <div className="analysis-section">
        <p className="notice analysis-error" role="alert">
          {resource.message}
        </p>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => setRevision((value) => value + 1)}
        >
          Retry IR
        </button>
      </div>
    );
  const ir = resource.data;

  return (
    <div className="analysis-section ir-panel">
      <div className="ir-toolbar">
        <div
          className="segmented"
          role="group"
          aria-label="Intermediate representation view"
        >
          <button
            type="button"
            aria-pressed={view === "graph"}
            onClick={() => setView("graph")}
          >
            Graph
          </button>
          <button
            type="button"
            aria-pressed={view === "details"}
            onClick={() => setView("details")}
          >
            Task details
          </button>
          <button
            type="button"
            aria-pressed={view === "issues"}
            onClick={() => setView("issues")}
          >
            Issues ({ir.issues.length})
          </button>
          <button
            type="button"
            aria-pressed={view === "json"}
            onClick={() => setView("json")}
          >
            JSON
          </button>
        </div>
        <button
          type="button"
          className="button button-secondary"
          onClick={() =>
            downloadJson(ir, `${filename.replace(/\.py$/i, "")}.ir.json`)
          }
        >
          <Download size={16} aria-hidden="true" /> Export IR JSON
        </button>
      </div>
      {view === "graph" && <TaskGraph graph={graphFromIR(ir)} />}
      {view === "details" && <IRDetails ir={ir} />}
      {view === "json" && (
        <pre
          className="ir-json"
          tabIndex={0}
          role="region"
          aria-label="Workflow IR JSON"
        >
          <code>{JSON.stringify(ir, null, 2)}</code>
        </pre>
      )}
      {view === "issues" &&
        (ir.issues.length ? (
          <ul className="diagnostic-list">
            {ir.issues.map((issue, index) => (
              <li key={index}>
                <span className="status-badge status-review">
                  {issue.severity}
                </span>
                <div>
                  <strong>{issue.message}</strong>
                  <small>
                    {sourceLabel(issue.source)}
                    {issue.task_id && ` · ${issue.task_id}`}
                  </small>
                  {issue.expression && <code>{issue.expression}</code>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No IR issues"
            message="All observed operations fit the current IR subset."
          />
        ))}
    </div>
  );
}
