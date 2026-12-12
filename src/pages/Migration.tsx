import { Check, FileCode2, Info, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { WorkflowReport } from "../components/WorkflowReport";
import { MigrationPackagePanel } from "../components/MigrationPackagePanel";
import { EmptyState, PageHeading } from "../components/WorkspaceUI";
import { useResource } from "../hooks/useResource";
import {
  analyzeExample,
  getPipeline,
  loadPipelines,
  parsePipeline,
  uploadPipeline,
} from "../services/api";
import type { PipelineDetail } from "../types/pipeline";
import type { ExamplePipeline } from "../types/workspace";

export function Migration({
  examples,
  error,
}: {
  examples?: ExamplePipeline[];
  error?: string;
}) {
  const [dag, setDag] = useState<File>();
  const [scripts, setScripts] = useState<File[]>([]);
  const [templateId, setTemplateId] = useState("");
  const [detail, setDetail] = useState<PipelineDetail>();
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState("");
  const [revision, setRevision] = useState(0);
  const sources = useResource(loadPipelines, revision);

  async function run(action: () => Promise<PipelineDetail>) {
    setPending(true);
    setActionError("");
    try {
      setDetail(await action());
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to analyze this source.",
      );
    } finally {
      setPending(false);
      setRevision((value) => value + 1);
    }
  }

  function startUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dag || pending) return;
    void run(async () => ({
      ...(await uploadPipeline(dag, scripts)),
      analysis: null,
    }));
  }

  return (
    <>
      <PageHeading
        title="Pipeline migration"
        description="Convert an Airflow DAG and its PySpark scripts into a Databricks job package."
      />
      <div className="notice">
        <Info size={18} aria-hidden="true" />
        <p>
          Upload the DAG and the scripts it calls. The DAG defines task order;
          the scripts contain the data processing logic.
        </p>
      </div>
      <div className="migration-start">
        <section className="panel detail-panel migration-upload-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">STEP 1 · SOURCE FILES</span>
              <h2>Upload your pipeline</h2>
              <p>
                Add the workflow definition and every transformation script it
                references.
              </p>
            </div>
          </div>
          <form className="upload-form" onSubmit={startUpload}>
            <label className="upload-field">
              <span>
                Airflow DAG <small>Required</small>
              </span>
              <input
                type="file"
                accept=".py"
                required
                disabled={pending}
                onChange={(event) => setDag(event.target.files?.[0])}
              />
            </label>
            <label className="upload-field">
              <span>
                Transformation scripts{" "}
                <small>Upload all referenced Python files</small>
              </span>
              <input
                type="file"
                accept=".py"
                multiple
                disabled={pending}
                onChange={(event) =>
                  setScripts(Array.from(event.target.files ?? []))
                }
              />
            </label>
            <p className="upload-guidance">
              <Info size={16} aria-hidden="true" />
              <span>Python files only · Up to 4 scripts · 256 KB per file</span>
            </p>
            <button
              type="submit"
              className="button button-primary"
              disabled={pending || !dag}
            >
              <Upload size={16} aria-hidden="true" /> Save source files
            </button>
          </form>
        </section>
        <section className="panel template-panel">
          <div className="panel-heading">
            <div>
              <h2>Start from a template</h2>
              <p>Analyze a maintained pipeline without uploading files.</p>
            </div>
          </div>
          <div className="template-tools">
            <label htmlFor="pipeline-template">Pipeline template</label>
            <div>
              <select
                id="pipeline-template"
                value={templateId}
                disabled={pending || !examples?.length}
                onChange={(event) => setTemplateId(event.target.value)}
              >
                <option value="">Select a pipeline</option>
                {examples?.map((example) => (
                  <option key={example.id} value={example.id}>
                    {example.name} — {example.description}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="button button-secondary"
                disabled={!templateId || pending}
                onClick={() => void run(() => analyzeExample(templateId))}
              >
                Analyze template
              </button>
            </div>
            {error && (
              <p className="template-error" role="status">
                {error}
              </p>
            )}
          </div>
        </section>
      </div>
      {pending && (
        <p className="loading-text" role="status">
          Processing source bundle…
        </p>
      )}
      {actionError && (
        <p className="notice analysis-error" role="alert">
          {actionError}
        </p>
      )}
      {detail?.analysis && (
        <WorkflowReport
          key={detail.id}
          detail={detail}
          analysis={detail.analysis}
        />
      )}
      {detail?.analysis?.valid && (
        <MigrationPackagePanel
          key={`migration-${detail.id}`}
          pipelineId={detail.id}
        />
      )}
      {detail && !detail.analysis && !pending && (
        <section className="panel workflow-report">
          <div className="panel-heading">
            <div>
              <h2>{detail.filename}</h2>
              <p>
                Files saved. Continue to inspect the workflow and detected
                operations.
              </p>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => void run(() => parsePipeline(detail.id))}
            >
              <Check size={16} aria-hidden="true" /> Analyze source
            </button>
          </div>
        </section>
      )}
      <section className="panel detail-panel saved-sources">
        <div className="panel-heading">
          <div>
            <h2>Saved source bundles</h2>
            <p>Reopen a prior upload or analysis.</p>
          </div>
        </div>
        {sources.state === "loading" && (
          <p className="loading-text" role="status">
            Loading saved sources…
          </p>
        )}
        {sources.state === "error" && (
          <EmptyState
            title="Saved sources unavailable"
            message={sources.message}
          />
        )}
        {sources.state === "ready" &&
          (sources.data.length ? (
            <ul className="source-list">
              {sources.data.map((record) => (
                <li key={record.id}>
                  <button
                    type="button"
                    disabled={pending}
                    aria-current={detail?.id === record.id ? "true" : undefined}
                    onClick={() => void run(() => getPipeline(record.id))}
                  >
                    <FileCode2 size={17} aria-hidden="true" />
                    <strong>{record.filename}</strong>
                    <span>
                      {record.parsed_at
                        ? "Analysis saved"
                        : "Awaiting analysis"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No saved sources"
              message="Upload an Airflow DAG and its referenced scripts to start a migration."
            />
          ))}
      </section>
    </>
  );
}
