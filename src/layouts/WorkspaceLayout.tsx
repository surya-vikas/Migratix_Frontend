import {
  ArrowDown,
  ChevronRight,
  FileChartColumn,
  History,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Workflow,
  X,
  GitPullRequestArrow,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Page } from "../hooks/usePage";

const links = [
  { page: "overview", label: "Overview", icon: LayoutDashboard },
  { page: "migration", label: "Pipeline migration", icon: GitPullRequestArrow },
  { page: "automation", label: "Automation", icon: Workflow },
  { page: "history", label: "Migration history", icon: History },
  { page: "verification", label: "Verification results", icon: ShieldCheck },
  { page: "reports", label: "Reports", icon: FileChartColumn },
  { page: "settings", label: "Settings", icon: Settings2 },
] as const;

const connectionText = {
  loading: "Checking API",
  ready: "API connected",
  error: "API unavailable",
};

export function WorkspaceLayout({
  page,
  connection,
  onRefresh,
  children,
}: {
  page: Page;
  connection: keyof typeof connectionText;
  onRefresh: () => void;
  children: ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const current = links.find((link) => link.page === page);

  return (
    <div className="workspace-shell">
      <a
        href="#page-content"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("page-content")?.focus();
        }}
      >
        Skip to content
      </a>
      {menuOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="nav-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside
        id="workspace-navigation"
        className={`sidebar ${menuOpen ? "is-open" : ""}`}
      >
        <div className="brand-row">
          <a
            href="#/overview"
            className="brand"
            aria-label="Migratex — Airflow to Databricks migration"
            onClick={() => setMenuOpen(false)}
          >
            <span>
              <strong>Migratex</strong>
              <small>Airflow to Databricks migration</small>
            </span>
          </a>
          <button
            type="button"
            className="icon-button nav-mobile"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Workspace" className="sidebar-nav">
          <div className="navigation-label">Workspace</div>
          {links.map(({ page: id, label, icon: Icon }) => (
            <a
              href={`#/${id}`}
              key={id}
              aria-label={label}
              aria-current={page === id ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <div className="platform-card">
          <span className="navigation-label">Migration platforms</span>
          <div className="platform-row">
            <span className="platform-dot source-dot" />
            <div>
              <strong>Apache Airflow</strong>
              <small>Source · PySpark</small>
            </div>
          </div>
          <ArrowDown className="platform-arrow" size={13} aria-hidden="true" />
          <div className="platform-row">
            <span className="platform-dot target-dot" />
            <div>
              <strong>Databricks</strong>
              <small>Target · Workflows + PySpark</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace-body">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              type="button"
              className="icon-button nav-mobile"
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              aria-controls="workspace-navigation"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span className="breadcrumb-root">Workspace</span>
            <ChevronRight
              className="breadcrumb-root"
              size={14}
              aria-hidden="true"
            />
            <strong>{current?.label}</strong>
          </div>
          <div className="topbar-actions">
            <span
              className={`connection connection-${connection}`}
              role="status"
            >
              <span />
              {connectionText[connection]}
            </span>
            <button
              type="button"
              className="icon-button"
              aria-label="Refresh workspace status"
              onClick={onRefresh}
            >
              <RefreshCw size={17} aria-hidden="true" />
            </button>
          </div>
        </header>
        <main id="page-content" tabIndex={-1} className="content">
          {children}
        </main>
      </div>
    </div>
  );
}
