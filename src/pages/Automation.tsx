import { useEffect, useState, type FormEvent } from "react";
import { EmptyState, PageHeading } from "../components/WorkspaceUI";
import {
  faultLabels,
  VerificationStatusBadge,
} from "../components/VerificationReportView";
import { useResource } from "../hooks/useResource";
import {
  approveOrchestration,
  getOrchestration,
  listOrchestrations,
  migrationArtifactUrl,
  orchestrationReportUrl,
  startOrchestration,
  verificationReportUrl,
} from "../services/api";
import type {
  OrchestrationRun,
  RunAttempt,
  RunStatus,
} from "../types/orchestration";
import type { Fault, VerificationDataset } from "../types/verification";

const statusLabels: Record<RunStatus, string> = {
  queued: "Queued",
  running: "Running",
  succeeded: "Active locally",
  awaiting_approval: "Awaiting approval",
  needs_review: "Needs review",
  inconclusive: "Inconclusive",
  failed: "Failed",
};

const stageLabels: Record<string, string> = {
  analyze: "Analyze source",
  generate_ir: "Build IR",
  validate_ir: "Validate IR",
  generate_target: "Generate target",
  execute: "Execute locally",
  verify: "Verify outputs",
  recommend: "Evaluate corrections",
  report: "Save report",
};

const candidateLabels = {
  generated: "Generated candidate",
  fault_rehearsal: "Injected-fault rehearsal",
  corrected: "Corrected candidate",
};

function inProgress(status: RunStatus) {
  return status === "queued" || status === "running";
}

function AttemptDetails({ attempt }: { attempt: RunAttempt }) {
  return (
    <article className="verification-output">
      <h3>
        Attempt {attempt.number} · {candidateLabels[attempt.candidate]}
      </h3>
      {attempt.verification_status ? (
        <VerificationStatusBadge status={attempt.verification_status} />
      ) : (
        <p>{attempt.status.replaceAll("_", " ")}</p>
      )}
      {attempt.message && <p>{attempt.message}</p>}
      <div className="heading-actions">
        {attempt.migration_id && (
          <a
            className="button button-secondary"
            href={`#/reports?migration=${encodeURIComponent(attempt.migration_id)}`}
          >
            View migration report
          </a>
        )}
        {attempt.migration_id && attempt.status !== "generating" && (
          <a
            className="button button-secondary"
            href={migrationArtifactUrl(attempt.migration_id, "artifacts")}
          >
            Download target package
          </a>
        )}
        {attempt.verification_id && (
          <a
            className="button button-secondary"
            href={verificationReportUrl(attempt.verification_id)}
          >
            Download verification report
          </a>
        )}
      </div>
      {attempt.confidence && (
        <details>
          <summary>Confidence {attempt.confidence.score}/100</summary>
          {attempt.confidence.cap_reason && (
            <p>
              {attempt.confidence.cap_reason} Raw score{" "}
              {attempt.confidence.raw_score}/100.
            </p>
          )}
          <ul className="automation-list">
            {attempt.confidence.factors.map((factor) => (
              <li key={factor.factor}>
                <strong>
                  {factor.factor.replaceAll("_", " ")} ·{" "}
                  {Math.round(factor.observed_fraction * 100)}% of{" "}
                  {factor.weight} points
                </strong>
                <span>{factor.evidence}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {attempt.suggestions.length > 0 && (
        <ul className="automation-list">
          {attempt.suggestions.map((item) => (
            <li key={`${item.code}-${item.output ?? ""}`}>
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
      )}
    </article>
  );
}

export function Automation() {
  const [pipeline, setPipeline] = useState("");
  const [dataset, setDataset] = useState<VerificationDataset>("edge");
  const [fault, setFault] = useState<Fault | "">("");
  const [limit, setLimit] = useState("");
  const [run, setRun] = useState<OrchestrationRun>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const history = useResource(listOrchestrations, revision);
  const runningId = run && inProgress(run.status) ? run.id : undefined;
  const previousId =
    run?.status === "awaiting_approval"
      ? run.activation?.previous_id
      : undefined;

  useEffect(() => {
    if (!runningId) return;
    const controller = new AbortController();
    let timer: number;
    async function poll(id: string) {
      try {
        const next = await getOrchestration(id, controller.signal);
        if (controller.signal.aborted) return;
        setRun(next);
        if (inProgress(next.status))
          timer = window.setTimeout(() => void poll(id), 900);
        else setRevision((value) => value + 1);
      } catch (err) {
        if (!controller.signal.aborted)
          setError(
            err instanceof Error
              ? err.message
              : "Run status unavailable. Select the run to reconnect.",
          );
      }
    }
    void poll(runningId);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [runningId, revision]);

  async function update(
    action: () => Promise<OrchestrationRun>,
    retryId?: string,
  ) {
    setBusy(true);
    setError("");
    try {
      setRun(await action());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update this run.",
      );
      if (retryId)
        setRun((await getOrchestration(retryId).catch(() => undefined)) ?? run);
    } finally {
      setBusy(false);
      setRevision((value) => value + 1);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pipelineId = pipeline.trim();
    void update(() =>
      startOrchestration({
        dataset,
        ...(pipelineId
          ? { pipeline_id: pipelineId }
          : fault
            ? { exercise_fault: fault }
            : {}),
        ...(limit ? { retry_limit: Number(limit) } : {}),
      }),
    );
  }

  return (
    <>
      <PageHeading
        title="Automation"
        description="Run pipeline analysis, package generation, and output verification as one process."
      />
      <div className="page-columns verification-controls">
        <section
          className="panel detail-panel"
          aria-labelledby="automation-start"
        >
          <div className="panel-heading">
            <div>
              <h2 id="automation-start">Start an orchestration</h2>
              <p>
                The registered Regional Sales pipeline can run end to end.
                Uploaded pipelines can be analyzed and packaged.
              </p>
            </div>
          </div>
          <form className="verification-form automation-form" onSubmit={submit}>
            <fieldset disabled={busy || (!!runningId && !error)}>
              <label className="saved-migration">
                Uploaded pipeline ID <small>Optional</small>
                <input
                  value={pipeline}
                  onChange={(event) => setPipeline(event.target.value)}
                  placeholder="Leave blank for the registered pipeline"
                />
              </label>
              <div className="verification-fields">
                <label>
                  Controlled input
                  <select
                    value={dataset}
                    disabled={!!pipeline.trim()}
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
                    value={pipeline.trim() ? "" : fault}
                    disabled={!!pipeline.trim()}
                    onChange={(event) =>
                      setFault(event.target.value as typeof fault)
                    }
                  >
                    <option value="">Generated baseline</option>
                    {Object.entries(faultLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        Rehearse: {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Retry limit
                  <input
                    type="number"
                    min="0"
                    max="3"
                    step="1"
                    value={limit}
                    onChange={(event) => setLimit(event.target.value)}
                    placeholder="Server default"
                  />
                </label>
              </div>
              <button type="submit" className="button button-primary">
                Start migration run
              </button>
            </fieldset>
          </form>
        </section>
        <section
          className="panel detail-panel"
          aria-labelledby="automation-recent"
        >
          <div className="panel-heading">
            <div>
              <h2 id="automation-recent">Recent runs</h2>
              <p>Saved orchestration and approval history</p>
            </div>
          </div>
          {history.state === "loading" && (
            <p className="loading-text" role="status">
              Loading runs…
            </p>
          )}
          {history.state === "error" && (
            <p className="loading-text" role="alert">
              {history.message}
            </p>
          )}
          {history.state === "ready" &&
            (history.data.length ? (
              <ul className="verification-history">
                {history.data.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      disabled={busy}
                      aria-current={run?.id === item.id ? "true" : undefined}
                      onClick={() =>
                        void update(() => getOrchestration(item.id))
                      }
                    >
                      <span>
                        <strong>{item.pipeline_key ?? "Pipeline run"}</strong>
                        <small>
                          {new Date(item.created_at).toLocaleString()}
                        </small>
                      </span>
                      <span className="automation-history-status">
                        {statusLabels[item.status]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No orchestration runs"
                message="Start a migration run to populate this history."
              />
            ))}
        </section>
      </div>
      {error && (
        <p className="notice analysis-error" role="alert">
          {error}
        </p>
      )}
      {run && (
        <section
          className="panel detail-panel automation-report"
          aria-labelledby="automation-report"
        >
          <div className="panel-heading">
            <div>
              <h2 id="automation-report">Run report</h2>
              <p role="status">
                {statusLabels[run.status]}
                {run.message && ` · ${run.message}`}
              </p>
            </div>
            {!runningId && (
              <a
                className="button button-secondary"
                href={orchestrationReportUrl(run.id)}
              >
                Download run report
              </a>
            )}
          </div>
          <p>
            Controlled input {run.request.dataset} · Retry limit{" "}
            {run.retry_limit} · {run.attempts.length} recorded attempts
          </p>
          <details open={!!runningId}>
            <summary>Stage history</summary>
            <ol className="automation-list">
              {run.stages.map((stage, index) => (
                <li key={index}>
                  <strong>
                    {stageLabels[stage.name] ?? stage.name}
                    {stage.attempt && ` · Attempt ${stage.attempt}`} ·{" "}
                    {stage.status}
                  </strong>
                  {stage.message && <span>{stage.message}</span>}
                </li>
              ))}
            </ol>
          </details>
          {run.attempts.length > 0 && (
            <p>
              Confidence summarizes recorded evidence on a 100-point scale.
              Verification applies to the tested inputs.
            </p>
          )}
          {run.attempts.map((attempt) => (
            <AttemptDetails key={attempt.number} attempt={attempt} />
          ))}
          {previousId && (
            <div className="notice automation-approval">
              <strong>Approve local replacement</strong>
              <p>
                Active package <code>{previousId}</code>
              </p>
              <p>
                Verified candidate <code>{run.activation?.candidate_id}</code>
              </p>
              <button
                className="button button-primary"
                type="button"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      "Make the verified candidate your active local migration? Both packages will be kept.",
                    )
                  ) {
                    void update(
                      () => approveOrchestration(run.id, previousId),
                      run.id,
                    );
                  }
                }}
              >
                Approve replacement
              </button>
            </div>
          )}
        </section>
      )}
    </>
  );
}
