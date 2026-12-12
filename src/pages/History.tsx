import { useCallback, useState } from "react";
import { JobsTable } from "../components/JobsTable";
import { jobLabels } from "../components/StatusBadge";
import { EmptyState, PageHeading } from "../components/WorkspaceUI";
import { useResource } from "../hooks/useResource";
import { loadJobs } from "../services/api";
import { jobStatuses, type JobStatus } from "../types/workspace";

function WorkspaceJobs({
  status,
  refresh,
}: {
  status: JobStatus | "";
  refresh: number;
}) {
  const [offset, setOffset] = useState(0);
  const load = useCallback(
    (signal: AbortSignal) => loadJobs(signal, offset, status),
    [offset, status],
  );
  const result = useResource(load, refresh);

  if (result.state === "loading")
    return (
      <p className="loading-text" role="status">
        Loading migration jobs…
      </p>
    );
  if (result.state === "error")
    return (
      <EmptyState
        title="Migration history unavailable"
        message={result.message}
      />
    );
  const { items, total, limit } = result.data;
  if (!total)
    return (
      <EmptyState
        title={status ? "No matching jobs" : "No migration jobs yet"}
        message={
          status
            ? "Try another status or clear the filter."
            : "Generate a migration package to add the first job."
        }
      />
    );

  return (
    <>
      <JobsTable items={items} />
      {total > limit && (
        <div className="pagination">
          <button
            className="button button-secondary"
            type="button"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - limit))}
          >
            Previous
          </button>
          <span>
            {offset + 1}–{Math.min(offset + limit, total)} of {total}
          </span>
          <button
            className="button button-secondary"
            type="button"
            disabled={offset + limit >= total}
            onClick={() => setOffset(offset + limit)}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}

export function History({ refresh }: { refresh: number }) {
  const [status, setStatus] = useState<JobStatus | "">("");
  return (
    <>
      <PageHeading
        title="Migration history"
        description="Review generated packages and comparison results."
      />
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Workspace migration jobs</h2>
            <p>Select a migration ID to open its report.</p>
          </div>
          <div className="heading-actions">
            <label className="filter-label">
              Status{" "}
              <select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as JobStatus | "")
                }
              >
                <option value="">All statuses</option>
                {jobStatuses.map((value) => (
                  <option key={value} value={value}>
                    {jobLabels[value]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <WorkspaceJobs key={status} status={status} refresh={refresh} />
      </section>
    </>
  );
}
