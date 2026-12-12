import {
  ArrowRight,
  CircleAlert,
  Files,
  GitPullRequestArrow,
  PackageCheck,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { JobsTable } from "../components/JobsTable";
import { verificationLabels } from "../components/VerificationReportView";
import { EmptyState, PageHeading } from "../components/WorkspaceUI";
import { useResource } from "../hooks/useResource";
import { loadOverview } from "../services/api";
import type { DashboardOverview } from "../types/workspace";

const outcomes = [
  ["equivalent_for_tested_input", "var(--green)"],
  ["not_equivalent", "#b24a35"],
  ["inconclusive", "var(--amber-chart)"],
  ["execution_failed", "#6b7485"],
] as const;

function VerificationBreakdown({
  counts,
}: {
  counts: DashboardOverview["verification_counts"];
}) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const gradient = outcomes
    .map(([key, color], index) => {
      const earlier = outcomes
        .slice(0, index)
        .reduce((sum, [status]) => sum + counts[status], 0);
      const start = total ? (100 * earlier) / total : 0;
      const end = total ? (100 * (earlier + counts[key])) / total : 0;
      return `${color} ${start}% ${end}%`;
    })
    .join(", ");
  return (
    <section className="panel chart-panel" aria-labelledby="breakdown-title">
      <div className="panel-heading">
        <div>
          <h2 id="breakdown-title">Verification outcomes</h2>
          <p>Latest recorded comparison per migration job</p>
        </div>
        <a href="#/verification" className="text-link">
          Verification results <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
      {total ? (
        <div className="donut-wrap">
          <div
            className="donut"
            style={{ background: `conic-gradient(${gradient})` }}
            aria-hidden="true"
          >
            <div>
              <strong>{total}</strong>
              <span>Jobs with results</span>
            </div>
          </div>
          <ul className="breakdown-legend">
            {outcomes.map(([key, color]) => (
              <li key={key}>
                <span
                  className="legend-dot"
                  style={{ backgroundColor: color }}
                />
                <span>{verificationLabels[key][0]}</span>
                <strong>{counts[key]}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <EmptyState
          title="No linked comparisons"
          message="Verify a generated package to add its outcome here."
        />
      )}
    </section>
  );
}

function WorkspaceOverview({ data }: { data: DashboardOverview }) {
  const metrics = [
    {
      label: "Total pipelines",
      value: data.total_pipelines,
      note: "Saved source bundles",
      icon: Files,
      tone: "teal",
    },
    {
      label: "Total migration jobs",
      value: data.total_migration_jobs,
      note: "All recorded jobs",
      icon: GitPullRequestArrow,
      tone: "blue",
    },
    {
      label: "Successful migrations",
      value: data.successful_migrations,
      note: "Packages with complete mappings",
      icon: PackageCheck,
      tone: "green",
    },
    {
      label: "Failed migrations",
      value: data.failed_migrations,
      note: "Package generation failures",
      icon: CircleAlert,
      tone: "amber",
    },
    {
      label: "Verification success rate",
      value:
        data.verification_success_rate === null
          ? "—"
          : `${data.verification_success_rate}%`,
      note: "Equivalent among jobs with results",
      icon: ShieldCheck,
      tone: "green",
    },
  ];
  return (
    <div className="overview">
      <div className="metrics">
        {metrics.map(({ label, value, note, icon: Icon, tone }) => (
          <section className="panel metric" key={label} aria-label={label}>
            <div className="metric-label">
              <span>{label}</span>
              <span className={`icon-tile tone-${tone}`}>
                <Icon size={17} aria-hidden="true" />
              </span>
            </div>
            <strong>{value}</strong>
            <small>{note}</small>
          </section>
        ))}
      </div>
      <section className="panel recent-panel">
        <div className="panel-heading">
          <div>
            <h2>Recent activity</h2>
            <p>Latest migration jobs and their comparison outcomes</p>
          </div>
          <a href="#/history" className="text-link">
            Migration history <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        {data.recent_jobs.length ? (
          <JobsTable items={data.recent_jobs} />
        ) : (
          <EmptyState
            title="No migration activity"
            message="Analyze a source and generate your first migration package."
          />
        )}
      </section>
      <VerificationBreakdown counts={data.verification_counts} />
    </div>
  );
}

export function Overview({ refresh }: { refresh: number }) {
  const result = useResource(loadOverview, refresh);
  return (
    <>
      <PageHeading
        title="Overview"
        description="Convert Airflow and PySpark pipelines to Databricks jobs. Review generated code and compare outputs."
        actions={
          <a className="button button-primary" href="#/migration">
            <Plus size={17} aria-hidden="true" /> New migration
          </a>
        }
      />
      {result.state === "loading" && (
        <p className="loading-text" role="status">
          Loading workspace activity…
        </p>
      )}
      {result.state === "error" && (
        <p className="notice analysis-error" role="alert">
          {result.message}
        </p>
      )}
      {result.state === "ready" && <WorkspaceOverview data={result.data} />}
    </>
  );
}
