import { Database } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="empty-state" role="status">
      <span className="icon-tile">
        <Database size={19} aria-hidden="true" />
      </span>
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}
