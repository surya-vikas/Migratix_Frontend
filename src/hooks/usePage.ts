import { useSyncExternalStore } from "react";

export const pages = [
  "overview",
  "migration",
  "automation",
  "history",
  "verification",
  "reports",
  "settings",
] as const;
export type Page = (typeof pages)[number];

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

function currentPage(): Page {
  const path = window.location.hash.slice(2).split("?", 1)[0];
  return pages.find((page) => path === page) ?? "overview";
}

export function usePage(): Page {
  return useSyncExternalStore(subscribe, currentPage, () => "overview");
}

export function useRouteQuery(): URLSearchParams {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  return new URLSearchParams(hash.split("?")[1]);
}
