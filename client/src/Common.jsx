import React, { useState, useEffect } from "react";
import {
  Bookmark,
  BookOpen,
  CircleAlert,
  RefreshCw,
  LockKeyhole,
  UsersRound,
} from "lucide-react";
import { api } from "#data";

export const date = (value) =>
  new Date(value).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
export const list = (value) => [
  ...new Set(
    (value ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  ),
];
export function useData(path, revision = 0) {
  const [result, set] = useState({});
  const [attempt, refresh] = useState(0);
  useEffect(() => {
    if (!path) return;
    const request = new AbortController();
    // Abort obsolete reads, including responses from the previous team.
    api(path, { signal: request.signal })
      .then((data) => {
        if (!request.signal.aborted) set({ path, data });
      })
      .catch((e) => {
        if (!request.signal.aborted) set({ path, error: e.message });
      });
    return () => request.abort();
  }, [path, revision, attempt]);
  return {
    ...(result.path === path ? result : {}),
    retry: () => refresh((n) => n + 1),
  };
}

export function IconButton({ label, children, className = "", ...props }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={`icon-btn ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
export function BookmarkButton({ item, kind, toggle }) {
  const active = item.isBookmarked;
  return (
    <IconButton
      label={kind + " 북마크" + (active ? " 해제" : "")}
      className={active ? "marked" : ""}
      aria-pressed={active}
      onClick={toggle}
    >
      <Bookmark fill={active ? "currentColor" : "none"} />
    </IconButton>
  );
}
export function Scope({ value }) {
  return value === "team" ? (
    <span className="scope team">
      <UsersRound />팀 공유
    </span>
  ) : (
    <span className="scope">
      <LockKeyhole />
      나만 보기
    </span>
  );
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <RefreshCw />
      불러오는 중…
    </div>
  );
}
export function Alert({ message, retry }) {
  return message ? (
    <div role="alert" className="error">
      <CircleAlert />
      {message}
      {retry && (
        <button onClick={retry} type="button">
          다시 시도
        </button>
      )}
    </div>
  ) : null;
}
export function Empty({ title, children }) {
  return (
    <div className="empty">
      <BookOpen />
      <h2>{title}</h2>
      {children}
    </div>
  );
}
export function Field({ label, children, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  );
}
export function Tags({ values }) {
  return values?.length ? (
    <div className="tags">
      {values.map((t) => (
        <span key={t}>{t}</span>
      ))}
    </div>
  ) : null;
}
export function splitDate(thing) {
  return [thing.author || "저자 미상", thing.year].filter(Boolean).join(" · ");
}
