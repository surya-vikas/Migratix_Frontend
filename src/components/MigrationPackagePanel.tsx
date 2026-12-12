import { Download, FileCode2, ShieldCheck, Workflow } from "lucide-react";
import { useState } from "react";
import { migrationArtifactUrl, startMigration } from "../services/api";
import type { MappingStatus, MigrationResult } from "../types/migration";

export const mappingLabels: Record<MappingStatus, string> = {
  supported: "Supported",
  supported_with_warning: "Supported with warning",
  requires_manual_review: "Requires manual review",
  unsupported: "Unsupported",
};

export function MigrationPackagePanel({ pipelineId }: { pipelineId: string }) {
  const [job, setJob] = useState<MigrationResult>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const summary = job?.summary;

  async function generate() {
    setPending(true);
    setError("");
    try {
      const result = await startMigration(pipelineId);
      setJob(result);
      if (result.error) setError(result.error);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate the migration package.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      className="panel workflow-report"
      aria-labelledby="migration-package-title"
    >
      <div className="panel-heading">
        <div>
          <h2 id="migration-package-title">Databricks migration</h2>
          <p>
            Generate a Jobs API 2.2 configuration and PySpark task scripts for
            review.
          </p>
        </div>
        <button
          type="button"
          className="button button-primary"
          disabled={pending}
          onClick={() => void generate()}
        >
          <Workflow size={16} aria-hidden="true" />
          {pending ? "Generating package…" : "Generate migration package"}
        </button>
      </div>
      {error && (
        <p className="notice analysis-error migration-error" role="alert">
          {error}
        </p>
      )}
      {job && summary && (
        <div className="analysis-section migration-result">
          <div className="ir-toolbar">
            <p role="status" className="analysis-note">
              <strong>
                {summary.migrated_tasks} of {summary.total_tasks} tasks migrated
              </strong>{" "}
              ·{" "}
              {summary.dependencies_preserved
                ? `${summary.dependency_count} dependencies preserved`
                : "Dependency preservation unconfirmed"}{" "}
              · {summary.estimated_completeness}% estimated completeness
            </p>
            <div className="heading-actions">
              <a
                href={migrationArtifactUrl(job.id, "configuration")}
                target="_blank"
                rel="noreferrer"
                className="button button-secondary"
              >
                <FileCode2 size={16} aria-hidden="true" /> View configuration
              </a>
              <a
                href={migrationArtifactUrl(job.id, "artifacts")}
                className="button button-secondary"
              >
                <Download size={16} aria-hidden="true" /> Download ZIP
              </a>
              <a
                href={`#/reports?migration=${encodeURIComponent(job.id)}`}
                className="button button-secondary"
              >
                View migration report
              </a>
              {job.pipeline_name === "regional_sales" && (
                <a
                  href={`#/verification?migration=${encodeURIComponent(job.id)}`}
                  className="button button-secondary"
                >
                  <ShieldCheck size={16} aria-hidden="true" /> Verify regional
                  sales
                </a>
              )}
            </div>
          </div>
          {summary.manual_review_tasks + summary.unsupported_tasks > 0 && (
            <p className="notice">
              Tasks requiring manual review or unsupported mappings appear as
              blocking placeholders in the package.
            </p>
          )}
          <details className="transformation">
            <summary>
              <strong>Task and operation mappings</strong>
            </summary>
            <div className="transformation-content">
              <ul className="migration-mappings">
                {Object.entries(summary.task_statuses).map(([task, status]) => (
                  <li key={task}>
                    <strong>{task}</strong>
                    <span>{mappingLabels[status]}</span>
                  </li>
                ))}
              </ul>
              {summary.operations.length > 0 && (
                <ul className="migration-mappings">
                  {summary.operations.map((operation) => (
                    <li key={operation.operation_id}>
                      <span>
                        {operation.task_id} ·{" "}
                        {operation.operation.replaceAll("_", " ")}
                      </span>
                      <span>
                        {mappingLabels[operation.status]}
                        {operation.emitted ? " · Generated" : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
          <details className="transformation">
            <summary>
              <strong>Warnings ({summary.warnings.length})</strong>
            </summary>
            <ul className="transformation-content diagnostic-list">
              {summary.warnings.map((warning, index) => (
                <li key={index}>
                  <div>
                    <strong>{warning.message}</strong>
                    {warning.task_id && (
                      <small>
                        {warning.task_id}
                        {warning.operation_id && ` · ${warning.operation_id}`}
                      </small>
                    )}
                  </div>
                </li>
              ))}
              {summary.warnings.length === 0 && <li>No migration warnings.</li>}
            </ul>
          </details>
        </div>
      )}
    </section>
  );
}
