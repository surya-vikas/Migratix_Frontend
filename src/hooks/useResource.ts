import { useEffect, useState } from "react";

type Resource<T> =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; data: T };

export function useResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  revision = 0,
): Resource<T> {
  const [result, setResult] = useState<{
    load: typeof load;
    revision: number;
    resource: Resource<T>;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setResult({ load, revision, resource: { state: "ready", data } });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          const message =
            error instanceof Error
              ? error.message
              : "Unable to reach the workspace API.";
          setResult({ load, revision, resource: { state: "error", message } });
        }
      },
    );
    return () => controller.abort();
  }, [load, revision]);

  return result?.load === load && result.revision === revision
    ? result.resource
    : { state: "loading" };
}
