import { Download, FileCode2 } from "lucide-react";
import { useState } from "react";
import type {
  DataLocation,
  PipelineAnalysis,
  PipelineDetail,
  PipelineTask,
} from "../types/pipeline";
import { EmptyState } from "./WorkspaceUI";
import { WorkflowIRPanel } from "./WorkflowIRPanel";
import { TaskGraph } from "./TaskGraph";
import { downloadJson } from "../services/download";

function Locations({
  label,
  locations,
}: {
  label: string;
  locations: DataLocation[];
}) {
  if (!locations.length) return null;
  return (
    <div className="location-block">
      <h4>{label}</h4>
      <ul>
        {locations.map((location, index) => (
          <li key={index}>
            <span className="format-label">
              {location.format ?? "Unknown format"}
            </span>
            <code>
              {location.paths.join(", ") ||
                location.path_expression ||
                "Path unresolved"}
            </code>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Transformations({ tasks }: { tasks: PipelineTask[] }) {
  const transformations = tasks.filter((task) => task.transformations.length);
  if (!transformations.length)
    return (
      <EmptyState
        title="No transformation scripts resolved"
        message="Review the task definitions and parser diagnostics."
      />
    );
  return (
    <div className="analysis-section transformation-list">
      {transformations.map((task, index) => (
        <details
          className="transformation"
          key={task.id}
          open={index === 0 || undefined}
        >
          <summary>
            <strong>{task.id}</strong>
            <span>{task.operator}</span>
          </summary>
          <div className="transformation-content">
            <Locations label="Input sources" locations={task.inputs} />
            <Locations label="Output destinations" locations={task.outputs} />
            {task.transformations.map((script) => (
              <section
                className="operations"
                key={`${script.file}/${script.callable}`}
              >
                <h4>
                  <FileCode2 size={16} aria-hidden="true" />
                  {script.file}
                  {script.callable && ` · ${script.callable}()`}
                </h4>
                {script.operations.length ? (
                  <ol>
                    {script.operations.map((operation, index) => (
                      <li key={index}>
                        <span>
                          <strong>{operation.name}</strong>
                          <small>Line {operation.line}</small>
                        </span>
                        <code>{operation.expression}</code>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p>
                    No supported Spark operations were resolved in this
                    callable.
                  </p>
                )}
              </section>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

export function WorkflowReport({
  detail,
  analysis,
}: {
  detail: PipelineDetail;
  analysis: PipelineAnalysis;
}) {
  const [view, setView] = useState<
    "workflow" | "transformations" | "warnings" | "ir"
  >("workflow");
  const state = !analysis.valid
    ? "Invalid workflow"
    : analysis.complete
      ? "Parsed"
      : "Partial analysis";
  const className = !analysis.valid
    ? "status-failed"
    : analysis.complete
      ? "status-succeeded"
      : "status-review";

  return (
    <section className="panel workflow-report" aria-labelledby="workflow-title">
      <div className="panel-heading">
        <div>
          <h2 id="workflow-title">{analysis.dag.id ?? detail.filename}</h2>
          <p>
            {detail.filename} · {analysis.tasks.length} tasks ·{" "}
            {analysis.graph.edges.length} dependencies
          </p>
        </div>
        <div className="heading-actions">
          <span className={`status-badge ${className}`}>
            <span />
            {state}
          </span>
          <button
            type="button"
            className="button button-secondary"
            onClick={() =>
              downloadJson(
                detail.analysis,
                `${detail.filename.replace(/\.py$/i, "")}.analysis.json`,
              )
            }
          >
            <Download size={16} aria-hidden="true" /> Export JSON
          </button>
        </div>
      </div>
      <div className="analysis-metadata">
        <span>
          <strong>Schedule</strong>{" "}
          {analysis.dag.schedule ??
            analysis.dag.schedule_expression ??
            "Unspecified"}
        </span>
        {analysis.dag.catchup !== null && (
          <span>
            <strong>Catchup</strong>{" "}
            {analysis.dag.catchup ? "Enabled" : "Disabled"}
          </span>
        )}
        {analysis.dag.description && <span>{analysis.dag.description}</span>}
      </div>
      <nav className="report-tabs" aria-label="Analysis views">
        <button
          type="button"
          aria-pressed={view === "workflow"}
          onClick={() => setView("workflow")}
        >
          Workflow
        </button>
        <button
          type="button"
          aria-pressed={view === "transformations"}
          onClick={() => setView("transformations")}
        >
          Transformations
        </button>
        <button
          type="button"
          aria-pressed={view === "warnings"}
          onClick={() => setView("warnings")}
        >
          Diagnostics <span>{analysis.warnings.length}</span>
        </button>
        <button
          type="button"
          aria-pressed={view === "ir"}
          onClick={() => setView("ir")}
        >
          Workflow IR
        </button>
      </nav>
      {view === "workflow" && <TaskGraph graph={analysis.graph} />}
      {view === "transformations" && <Transformations tasks={analysis.tasks} />}
      {view === "ir" && (
        <WorkflowIRPanel id={detail.id} filename={detail.filename} />
      )}
      {view === "warnings" &&
        (analysis.warnings.length ? (
          <ul className="analysis-section diagnostic-list">
            {analysis.warnings.map((warning, index) => (
              <li key={index}>
                <span
                  className={`status-badge ${warning.severity === "error" ? "status-failed" : "status-review"}`}
                >
                  {warning.severity === "error" ? "Error" : "Warning"}
                </span>
                <div>
                  <strong>{warning.message}</strong>
                  <small>
                    {warning.file}
                    {warning.line && `:${warning.line}`}
                    {warning.task_id && ` · ${warning.task_id}`}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No parser diagnostics"
            message="The source was recognized by the current static analysis subset."
          />
        ))}
    </section>
  );
}
