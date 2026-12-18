"use client";

import { useEffect, useState } from "react";
import { API_PATHS } from "../constants/apiKeys";
import type { PublicCourse, PublicCourseDetail } from "../Types";

export type LoadState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "notFound" }
  | { status: "error" };

/** Public, logged-out request to the API (no auth header, no login redirect). */
async function fetchPublic<T>(path: string): Promise<LoadState<T>> {
  const base = process.env.NEXT_PUBLIC_API_URL || "";
  const res = await fetch(`${base}${path}`);
  if (res.status === 404) return { status: "notFound" };
  if (!res.ok) return { status: "error" };
  const json = await res.json();
  return { status: "ready", data: json.data as T };
}

function usePublicData<T>(path: string | null) {
  const [state, setState] = useState<LoadState<T>>({ status: "loading" });

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    setState({ status: "loading" });
    fetchPublic<T>(path)
      .then((next) => {
        if (!cancelled) setState(next);
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  return state;
}

/** Published courses for the landing page. */
export function usePublishedCourses() {
  return usePublicData<PublicCourse[]>(API_PATHS.PUBLIC_COURSES);
}

/** One published course with its lessons, for the course preview page. */
export function usePublicCourse(id: string) {
  return usePublicData<PublicCourseDetail>(API_PATHS.PUBLIC_COURSE(id));
}
