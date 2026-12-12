import { FileCode2 } from "lucide-react";
import type { MigrationJob } from "../types/workspace";
import { StatusBadge } from "./StatusBadge";
import { VerificationStatusBadge } from "./VerificationReportView";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function JobsTable({ items }: { items: MigrationJob[] }) {
  return (
    <div
      className="table-container"
      tabIndex={0}
      role="region"
      aria-label="Migration job table"
    >
      <table className="jobs-table">
        <caption className="sr-only">Workspace migration jobs</caption>
        <thead>
          <tr>
            <th scope="col">Pipeline</th>
            <th scope="col">Migration ID</th>
            <th scope="col">Source platform</th>
            <th scope="col">Target platform</th>
            <th scope="col">Migration status</th>
            <th scope="col">Verification</th>
            <th scope="col">Created (UTC)</th>
          </tr>
        </thead>
        <tbody>
          {items.map((job) => (
            <tr key={job.id}>
              <td>
                <div className="pipeline-cell">
                  <span className="mini-tile">
                    <FileCode2 size={16} aria-hidden="true" />
                  </span>
                  <strong>{job.pipeline_name}</strong>
                </div>
              </td>
              <td>
                <a
                  className="text-link"
                  href={`#/reports?migration=${encodeURIComponent(job.id)}`}
                  aria-label={`Migration report for ${job.pipeline_name}, ${job.id}`}
                >
                  <code>{job.id}</code>
                </a>
              </td>
              <td>{job.source}</td>
              <td>{job.target}</td>
              <td>
                <StatusBadge
                  status={job.status}
                  requiresReview={job.requires_review}
                />
              </td>
              <td>
                {job.verification_status && job.verification_id ? (
                  <a
                    href={`#/verification?report=${encodeURIComponent(job.verification_id)}`}
                  >
                    <VerificationStatusBadge status={job.verification_status} />
                  </a>
                ) : (
                  <span className="muted">No result</span>
                )}
              </td>
              <td className="muted">
                <time dateTime={job.created_at}>
                  {dateFormat.format(new Date(job.created_at))}
                </time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
