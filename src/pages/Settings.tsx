import { ExternalLink } from "lucide-react";
import { PageHeading } from "../components/WorkspaceUI";
import type { Workspace } from "../types/workspace";

export function Settings({
  workspace,
  error,
}: {
  workspace?: Workspace;
  error?: string;
}) {
  const status = workspace?.status;
  const api = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");
  const apiDocs = api ? `${api}/docs` : "http://localhost:8000/docs";

  return (
    <>
      <PageHeading
        title="Settings"
        description="View workspace configuration and service status."
        actions={
          <a
            className="button button-secondary"
            href={apiDocs}
            target="_blank"
            rel="noreferrer"
          >
            API documentation <ExternalLink size={15} aria-hidden="true" />
          </a>
        }
      />
      {error && (
        <div className="notice" role="status">
          {error}
        </div>
      )}
      <div className="page-columns">
        <section className="panel detail-panel">
          <div className="panel-heading">
            <div>
              <h2>Workspace</h2>
              <p>Configuration reported by the backend</p>
            </div>
          </div>
          <dl className="details settings-details">
            <div>
              <dt>Project</dt>
              <dd>{status?.name ?? "—"}</dd>
            </div>
            <div>
              <dt>Version</dt>
              <dd>{status?.version ?? "—"}</dd>
            </div>
            <div>
              <dt>Environment</dt>
              <dd>{status?.environment ?? "—"}</dd>
            </div>
            <div>
              <dt>Metadata storage</dt>
              <dd>
                {workspace?.health.database === "ready" ? "SQLite ready" : "—"}
              </dd>
            </div>
            <div>
              <dt>Pipeline templates</dt>
              <dd>{status?.example_count ?? "—"}</dd>
            </div>
            <div>
              <dt>Stored migration jobs</dt>
              <dd>{status?.migration_job_count ?? "—"}</dd>
            </div>
          </dl>
        </section>
        <section className="panel detail-panel">
          <div className="panel-heading">
            <div>
              <h2>Platforms and capabilities</h2>
              <p>Migration and verification readiness</p>
            </div>
          </div>
          <dl className="details settings-details">
            <div>
              <dt>Source platform</dt>
              <dd>{status?.source ?? "—"}</dd>
            </div>
            <div>
              <dt>Target platform</dt>
              <dd>{status?.target ?? "—"}</dd>
            </div>
            <div>
              <dt>Migration engine</dt>
              <dd>
                {status
                  ? status.migration_available
                    ? "Available"
                    : "Planned"
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Verification engine</dt>
              <dd>
                {status
                  ? status.verification_available
                    ? "Available"
                    : "Planned"
                  : "—"}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}
