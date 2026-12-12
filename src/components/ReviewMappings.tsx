import type { MappingStatus, MigrationSummary } from "../types/migration";
import { mappingLabels } from "./MigrationPackagePanel";

function needsReview(status: MappingStatus) {
  return status === "requires_manual_review" || status === "unsupported";
}

export function ReviewMappings({
  summary,
}: {
  summary: MigrationSummary | null;
}) {
  if (!summary)
    return (
      <p className="analysis-note">
        Mapping details are unavailable for this package.
      </p>
    );
  const tasks = Object.entries(summary.task_statuses).filter(([, status]) =>
    needsReview(status),
  );
  const operations = summary.operations.filter((operation) =>
    needsReview(operation.status),
  );

  return (
    <section
      className="verification-limitations"
      aria-label="Unsupported operations"
    >
      <h3>Unsupported operations and manual review</h3>
      {!tasks.length && !operations.length && (
        <p>The mapping report has no blocking operations or tasks.</p>
      )}
      <ul className="automation-list">
        {tasks.map(([task, status]) => (
          <li key={task}>
            <strong>{task}</strong>
            <span>{mappingLabels[status]}</span>
          </li>
        ))}
        {operations.map((item) => (
          <li key={item.operation_id}>
            <strong>
              {item.task_id} · {item.operation.replaceAll("_", " ")}
            </strong>
            <span>
              {mappingLabels[item.status]}
              {item.message && ` · ${item.message}`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
