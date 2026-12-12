import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { usePage } from "./hooks/usePage";
import { useResource } from "./hooks/useResource";
import { WorkspaceLayout } from "./layouts/WorkspaceLayout";
import { Automation } from "./pages/Automation";
import { History } from "./pages/History";
import { Migration } from "./pages/Migration";
import { Overview } from "./pages/Overview";
import { Reports } from "./pages/Reports";
import { Settings } from "./pages/Settings";
import { Verification } from "./pages/Verification";
import { loadWorkspace } from "./services/api";
import "./style.css";

function App() {
  const page = usePage();
  const [revision, setRevision] = useState(0);
  const result = useResource(loadWorkspace, revision);
  const workspace = result.state === "ready" ? result.data : undefined;
  const error = result.state === "error" ? result.message : undefined;

  return (
    <WorkspaceLayout
      page={page}
      connection={result.state}
      onRefresh={() => setRevision((value) => value + 1)}
    >
      {page === "overview" && <Overview refresh={revision} />}
      {page === "migration" && (
        <Migration examples={workspace?.examples} error={error} />
      )}
      {page === "history" && <History refresh={revision} />}
      {page === "automation" && <Automation />}
      {page === "verification" && <Verification />}
      {page === "reports" && <Reports refresh={revision} />}
      {page === "settings" && <Settings workspace={workspace} error={error} />}
    </WorkspaceLayout>
  );
}

const mount = document.getElementById("root");
if (!mount) throw new Error("The application root is missing.");
createRoot(mount).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
