import type { JobStatus } from "../types/workspace";

export const jobLabels: Record<JobStatus, string> = {
  succeeded: "Package generated",
  running: "Running",
  queued: "Queued",
  failed: "Failed",
};

export function StatusBadge({
  status,
  requiresReview = false,
}: {
  status: JobStatus;
  requiresReview?: boolean;
}) {
  const needsReview = status === "succeeded" && requiresReview;
  return (
    <span className={`status-badge status-${needsReview ? "review" : status}`}>
      <span />
      {needsReview ? "Needs mapping review" : jobLabels[status]}
    </span>
  );
}
