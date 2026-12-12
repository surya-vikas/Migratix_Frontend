import { Download, FlaskConical, History, Play } from "lucide-react";
import { useCallback, useState, type FormEvent } from "react";
import { EmptyState, PageHeading } from "../components/WorkspaceUI";
import {
  VerificationReportView,
  VerificationStatusBadge,
  faultLabels,
} from "../components/VerificationReportView";
import { useResource } from "../hooks/useResource";
import { useRouteQuery } from "../hooks/usePage";
import { ReviewMappings } from "../components/ReviewMappings";
import {
  getMigration,
  getVerification,
  listVerifications,
  startVerification,
  verificationReportUrl,
} from "../services/api";
import type {
  Fault,
  VerificationDataset,
  VerificationReport,
  VerificationRequest,
} from "../types/verification";

function CandidateMappings({ id }: { id: string }) {
  const load = useCallback(
    (signal: AbortSignal) => getMigration(id, signal),
    [id],
  );
  const migration = useResource(load);
  return (
    <section className="panel analysis-section">
      {migration.state === "loading" && (
        <p role="status">Loading candidate mappings…</p>
      )}
      {migration.state === "error" && <p role="alert">{migration.message}</p>}
      {migration.state === "ready" && (
        <ReviewMappings summary={migration.data.summary} />
      )}
      {migration.state === "ready" && (
        <a
          className="text-link"
          href={`#/reports?migration=${encodeURIComponent(id)}`}
        >
          View complete migration report
        </a>
      )}
    </section>
  );
}

export function Verification() {
  const query = useRouteQuery();
  const reportId = query.get("report") ?? "";
  const migrationId = query.get("migration") ?? "";
  return (
    <VerificationWorkspace
      key={`${reportId}/${migrationId}`}
      reportId={reportId}
      migrationId={migrationId}
    />
  );
}

function VerificationWorkspace({
  reportId,
  migrationId,
}: {
  reportId: string;
  migrationId: string;
}) {
  const [dataset, setDataset] = useState<VerificationDataset>("edge");
  const [fault, setFault] = useState<Fault | "">("");
  const [strategy, setStrategy] =
    useState<NonNullable<VerificationRequest["strategy"]>>("auto");
  const [saved, setSaved] = useState(migrationId);
  const [selected, setReport] = useState<VerificationReport>();
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const reports = useResource(listVerifications, revision);
  const loadLinked = useCallback(
    (signal: AbortSignal) =>
      reportId ? getVerification(reportId, signal) : Promise.resolve(undefined),
    [reportId],
  );
  const linked = useResource(loadLinked);
  const report =
    selected ?? (linked.state === "ready" ? linked.data : undefined);
  const candidate =
    report?.candidate_migration_job_id ??
    report?.verified_migration_job_id ??
    report?.request.migration_job_id;

  async function load(
    label: string,
    action: () => Promise<VerificationReport>,
  ) {
    setPending(label);
    setError("");
    try {
      setReport(await action());
      setRevision((value) => value + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The verification report could not be loaded.",
      );
    } finally {
      setPending("");
    }
  }

  function start(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    void load("Running local Spark comparison…", () =>
      startVerification({
        mode: "case",
        dataset,
        strategy,
        ...(saved.trim()
          ? { migration_job_id: saved.trim() }
          : { fault: fault || null }),
      }),
    );
  }

  return (
    <>
      <PageHeading
        title="Verification results"
        description="Compare the source and generated outputs using controlled inputs."
        actions={
          report && (
            <a
              className="button button-secondary"
              href={verificationReportUrl(report.id)}
            >
              <Download size={16} aria-hidden="true" /> Download comparison JSON
            </a>
          )
        }
      />
      <div className="page-columns verification-controls">
        <section className="panel detail-panel" aria-labelledby="verify-run">
          <div className="panel-heading">
            <div>
              <h2 id="verify-run">Run a comparison</h2>
              <p>
                Source and candidate run in separate work directories on local
                Spark.
              </p>
            </div>
          </div>
          <form onSubmit={start} className="verification-form">
            <fieldset disabled={!!pending}>
              <div className="verification-fields">
                <label>
                  Controlled input
                  <select
                    value={dataset}
                    onChange={(event) =>
                      setDataset(event.target.value as typeof dataset)
                    }
                  >
                    <option value="edge">Edge cases</option>
                    <option value="nominal">Nominal only</option>
                    <option value="public">NOAA precipitation</option>
                  </select>
                </label>
                <label>
                  Candidate
                  <select
                    value={fault}
                    disabled={!!saved.trim()}
                    onChange={(event) =>
                      setFault(event.target.value as typeof fault)
                    }
                  >
                    <option value="">Generated baseline</option>
                    {Object.entries(faultLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Comparison strategy
                  <select
                    value={strategy}
                    onChange={(event) =>
                      setStrategy(event.target.value as typeof strategy)
                    }
                  >
                    <option value="auto">Automatic</option>
                    <option value="exact">Exact in memory</option>
                    <option value="partitioned">Partitioned exact</option>
                  </select>
                </label>
              </div>
              <label className="saved-migration">
                Saved regional sales migration ID <small>Optional</small>
                <input
                  value={saved}
                  placeholder="Use the generated baseline"
                  onChange={(event) => setSaved(event.target.value)}
                />
              </label>
            </fieldset>
            <div className="heading-actions">
              <button
                className="button button-primary"
                type="submit"
                disabled={!!pending}
              >
                <Play size={16} aria-hidden="true" /> Run comparison
              </button>
              <button
                className="button button-secondary"
                type="button"
                disabled={!!pending}
                onClick={() =>
                  void load("Running the 10-case experiment…", () =>
                    startVerification({ mode: "suite", strategy }),
                  )
                }
              >
                <FlaskConical size={16} aria-hidden="true" /> Run fault suite
              </button>
            </div>
          </form>
        </section>
        <section
          className="panel detail-panel"
          aria-labelledby="verify-history"
        >
          <div className="panel-heading">
            <div>
              <h2 id="verify-history">Recent reports</h2>
              <p>Saved local verification runs</p>
            </div>
          </div>
          {reports.state === "loading" && (
            <p className="loading-text" role="status">
              Loading reports…
            </p>
          )}
          {reports.state === "error" && (
            <p className="loading-text" role="status">
              {reports.message}
            </p>
          )}
          {reports.state === "ready" &&
            (reports.data.length ? (
              <ul className="verification-history">
                {reports.data.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={item.id === report?.id ? "true" : undefined}
                      disabled={!!pending}
                      onClick={() =>
                        void load("Opening saved report…", () =>
                          getVerification(item.id),
                        )
                      }
                    >
                      <History size={15} aria-hidden="true" />
                      <span>
                        <strong>
                          {item.request.mode === "suite"
                            ? "Fault suite"
                            : item.request.fault
                              ? faultLabels[item.request.fault]
                              : "Baseline comparison"}
                        </strong>
                        <small>
                          {new Date(item.created_at).toLocaleString()}
                        </small>
                      </span>
                      <VerificationStatusBadge status={item.status} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No verification reports"
                message="Run a comparison to save a report here."
              />
            ))}
        </section>
      </div>
      {pending && (
        <p className="notice" role="status">
          {pending}
        </p>
      )}
      {error && (
        <p className="notice analysis-error" role="alert">
          {error}
        </p>
      )}
      {!selected && reportId && linked.state === "loading" && (
        <p className="loading-text" role="status">
          Loading saved comparison…
        </p>
      )}
      {!selected && linked.state === "error" && (
        <p className="notice analysis-error" role="alert">
          {linked.message}
        </p>
      )}
      {report && <VerificationReportView key={report.id} report={report} />}
      {candidate && <CandidateMappings key={candidate} id={candidate} />}
    </>
  );
}
