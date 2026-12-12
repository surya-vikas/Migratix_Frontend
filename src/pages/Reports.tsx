import { Download } from "lucide-react";
import { useCallback } from "react";
import { JobsTable } from "../components/JobsTable";
import { mappingLabels } from "../components/MigrationPackagePanel";
import { ReviewMappings } from "../components/ReviewMappings";
import { StatusBadge } from "../components/StatusBadge";
import { VerificationReportView } from "../components/VerificationReportView";
import { EmptyState, PageHeading } from "../components/WorkspaceUI";
import { useRouteQuery } from "../hooks/usePage";
import { useResource } from "../hooks/useResource";
import {
  getMigrationReport,
  loadOverview,
  migrationArtifactUrl,
  migrationReportUrl,
  orchestrationReportUrl,
} from "../services/api";
import type { MigrationReport } from "../types/reporting";

const executionLabels = {
  not_run: "No execution recorded",
  completed: "Local execution completed",
  inconclusive: "Execution evidence unavailable",
  failed: "Local execution failed",
};

function ReportDetails({ report }: { report: MigrationReport }) {
  const {
    migration,
    pipeline,
    verification,
    confidence,
    recommendations,
    stages,
    artifacts,
  } = report;
  const summary = migration.summary;
  return (
    <div className="report-stack">
      <section className="panel" aria-labelledby="report-metadata">
        <div className="panel-heading">
          <div>
            <h2 id="report-metadata">{migration.pipeline_name}</h2>
            <p className="break-all">{migration.id}</p>
          </div>
          <StatusBadge
            status={migration.status}
            requiresReview={
              !!summary &&
              (!summary.dependencies_preserved ||
                summary.migrated_tasks < summary.total_tasks)
            }
          />
        </div>
        <div className="analysis-section report-stack">
          <dl className="report-metadata">
            <div>
              <dt>Source platform</dt>
              <dd>{report.source_platform}</dd>
            </div>
            <div>
              <dt>Target platform</dt>
              <dd>{report.target_platform}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>
                <time dateTime={migration.created_at}>
                  {new Date(migration.created_at).toLocaleString()}
                </time>
              </dd>
            </div>
            <div>
              <dt>Source DAG</dt>
              <dd>{pipeline?.filename ?? "Metadata unavailable"}</dd>
            </div>
            <div>
              <dt>Schedule</dt>
              <dd>{pipeline?.schedule ?? "Unspecified"}</dd>
            </div>
            <div>
              <dt>Source bundle ID</dt>
              <dd>{migration.pipeline_id}</dd>
            </div>
          </dl>
          {summary && (
            <dl className="verification-counts">
              <div>
                <dt>Tasks migrated</dt>
                <dd>
                  {summary.migrated_tasks}/{summary.total_tasks}
                </dd>
              </div>
              <div>
                <dt>Unsupported tasks</dt>
                <dd>{summary.unsupported_tasks}</dd>
              </div>
              <div>
                <dt>Manual review</dt>
                <dd>{summary.manual_review_tasks}</dd>
              </div>
              <div>
                <dt>Dependencies preserved</dt>
                <dd>
                  {summary.dependencies_preserved
                    ? summary.dependency_count
                    : "Unconfirmed"}
                </dd>
              </div>
            </dl>
          )}
          <ReviewMappings summary={summary} />
          {summary && (
            <details className="transformation">
              <summary>
                <strong>All operation mappings and warnings</strong>
              </summary>
              <div className="transformation-content">
                <ul className="migration-mappings">
                  {summary.operations.map((item) => (
                    <li key={item.operation_id}>
                      <strong>
                        {item.task_id} · {item.operation.replaceAll("_", " ")}
                      </strong>
                      <span>
                        {mappingLabels[item.status]}
                        {item.emitted && " · Generated"}
                      </span>
                    </li>
                  ))}
                </ul>
                <ul className="automation-list">
                  {summary.warnings.map((item, index) => (
                    <li key={index}>
                      <span>
                        {item.task_id && `${item.task_id} · `}
                        {item.message}
                      </span>
                    </li>
                  ))}
                  {report.source_diagnostics.map((item, index) => (
                    <li key={index}>
                      <span>
                        {item.file}
                        {item.line && `:${item.line}`} · {item.message}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          )}
        </div>
      </section>
      <section className="panel" aria-labelledby="report-evidence">
        <div className="panel-heading">
          <div>
            <h2 id="report-evidence">Execution evidence and artifacts</h2>
            <p>
              {executionLabels[report.execution.status]}
              {report.execution.recorded_cases > 0 &&
                ` · ${report.execution.recorded_cases} recorded comparison cases`}
            </p>
          </div>
        </div>
        <div className="analysis-section report-stack">
          <div className="heading-actions">
            {artifacts.some((item) => item.filename === "job.json") && (
              <a
                className="button button-secondary"
                href={migrationArtifactUrl(migration.id, "configuration")}
              >
                Open configuration
              </a>
            )}
            {artifacts.some((item) => item.filename === "bundle.zip") && (
              <a
                className="button button-secondary"
                href={migrationArtifactUrl(migration.id, "artifacts")}
              >
                Download package ZIP
              </a>
            )}
            {report.orchestration_id && (
              <a
                className="button button-secondary"
                href={orchestrationReportUrl(report.orchestration_id)}
              >
                Download orchestration log
              </a>
            )}
          </div>
          {artifacts.some((item) => item.archive_member) && (
            <details className="transformation">
              <summary>
                <strong>Package contents</strong>
              </summary>
              <ul className="transformation-content migration-mappings">
                {artifacts
                  .filter((item) => item.archive_member)
                  .map((item) => (
                    <li key={item.filename}>
                      <code>{item.filename}</code>
                    </li>
                  ))}
              </ul>
            </details>
          )}
          {stages.length > 0 && (
            <details className="transformation">
              <summary>
                <strong>
                  Orchestration stages · Attempt {report.orchestration_attempt}
                </strong>
              </summary>
              <ol className="transformation-content automation-list">
                {stages.map((stage, index) => (
                  <li key={index}>
                    <strong>
                      {stage.name.replaceAll("_", " ")} · {stage.status}
                    </strong>
                    {stage.message && <span>{stage.message}</span>}
                  </li>
                ))}
              </ol>
            </details>
          )}
          {report.errors.length > 0 && (
            <section className="notice analysis-error report-stack">
              <h3>Recorded errors and review notes</h3>
              <ul>
                {report.errors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </section>
      {verification && (
        <VerificationReportView key={verification.id} report={verification} />
      )}
      <section className="panel" aria-labelledby="report-confidence">
        <div className="panel-heading">
          <div>
            <h2 id="report-confidence">Confidence and recommendations</h2>
            <p>
              {confidence
                ? `${confidence.score}/100 · Evidence from the recorded migration and comparison`
                : "No confidence score is available."}
            </p>
          </div>
        </div>
        <div className="analysis-section report-stack">
          {confidence && (
            <details className="transformation">
              <summary>
                <strong>Score breakdown</strong>
              </summary>
              <ul className="transformation-content automation-list">
                {confidence.factors.map((item) => (
                  <li key={item.factor}>
                    <strong>
                      {item.factor} ·{" "}
                      {(item.weight * item.observed_fraction).toFixed(2)} of{" "}
                      {item.weight} points
                    </strong>
                    <span>{item.evidence}</span>
                  </li>
                ))}
              </ul>
              {confidence.cap_reason && (
                <p className="transformation-content">
                  Raw score {confidence.raw_score}/100. {confidence.cap_reason}.
                </p>
              )}
            </details>
          )}
          {recommendations.length ? (
            <ul className="automation-list">
              {recommendations.map((item) => (
                <li key={`${item.code}/${item.output ?? ""}`}>
                  <strong>
                    {item.title}
                    {item.output && ` · ${item.output}`}
                  </strong>
                  <span>
                    {item.action}
                    {item.applied_in_attempt &&
                      ` Applied in attempt ${item.applied_in_attempt}.`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="analysis-note">No recommendations were recorded.</p>
          )}
          <ul className="report-limitations">
            {report.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function SavedReport({ id, refresh }: { id: string; refresh: number }) {
  const load = useCallback(
    (signal: AbortSignal) => getMigrationReport(id, signal),
    [id],
  );
  const result = useResource(load, refresh);
  if (result.state === "loading")
    return (
      <p className="loading-text" role="status">
        Assembling migration report…
      </p>
    );
  if (result.state === "error")
    return (
      <p className="notice analysis-error" role="alert">
        {result.message}
      </p>
    );
  return (
    <>
      <div className="report-toolbar">
        <a className="button button-primary" href={migrationReportUrl(id)}>
          <Download size={16} aria-hidden="true" /> Download migration report
        </a>
      </div>
      <ReportDetails report={result.data} />
    </>
  );
}

function ReportDirectory({ refresh }: { refresh: number }) {
  const result = useResource(loadOverview, refresh);
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Recent migration reports</h2>
          <p>Select a migration ID to open its report.</p>
        </div>
      </div>
      {result.state === "loading" && (
        <p className="loading-text" role="status">
          Loading migrations…
        </p>
      )}
      {result.state === "error" && (
        <p className="notice analysis-error" role="alert">
          {result.message}
        </p>
      )}
      {result.state === "ready" &&
        (result.data.recent_jobs.length ? (
          <JobsTable items={result.data.recent_jobs} />
        ) : (
          <EmptyState
            title="No migration reports"
            message="Generate a migration package to create the first report."
          />
        ))}
    </section>
  );
}

export function Reports({ refresh }: { refresh: number }) {
  const id = useRouteQuery().get("migration");
  return (
    <>
      <PageHeading
        title="Migration reports"
        description="Review pipeline details, task mappings, execution evidence, and recommendations."
        actions={
          <a className="button button-secondary" href="#/history">
            Browse migration history
          </a>
        }
      />
      {id ? (
        <SavedReport id={id} refresh={refresh} />
      ) : (
        <ReportDirectory refresh={refresh} />
      )}
    </>
  );
}
