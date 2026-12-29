"use client";

import Link from "next/link";
import { useState } from "react";
import type { Activity } from "@/db/schema";
import { timeAgo } from "@/lib/format";
import { FormError, TextField, useSubmit } from "../form";
import { Panel, useAdminRun } from "./ui";

export function ActivityPanel({
  entries,
  actions,
  page,
  pages,
  total,
  action,
}: {
  entries: Activity[];
  actions: string[];
  page: number;
  pages: number;
  total: number;
  action: string;
}) {
  return (
    <Panel
      title="Activity log"
      note={`${total} entries. Every administrative change, with who made it and when.`}
      action={
        <form method="get" className="flex gap-2">
          <select
            name="action"
            className="field !min-h-10 !py-1 text-sm"
            defaultValue={action}
            onChange={(event) => event.target.form?.requestSubmit()}
          >
            <option value="">Every action</option>
            {actions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-sm">
            Filter
          </button>
        </form>
      }
    >
      <div className="scroller">
        <table className="grid-table min-w-[46rem]">
          <thead>
            <tr>
              <th scope="col">Action</th>
              <th scope="col">Target</th>
              <th scope="col">Detail</th>
              <th scope="col">Administrator</th>
              <th scope="col">When</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className="font-bold whitespace-nowrap text-white">{entry.action}</td>
                <td>{entry.target ?? "—"}</td>
                <td className="max-w-[26rem] text-ash">{entry.detail ?? ""}</td>
                <td className="whitespace-nowrap">{entry.adminName}</td>
                <td className="whitespace-nowrap text-ash" title={entry.createdAt.toISOString()}>
                  {timeAgo(entry.createdAt)}
                </td>
              </tr>
            ))}
            {entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-ash">
                  Nothing logged yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {pages > 1 ? (
        <nav aria-label="Activity pages" className="mt-5 flex items-center justify-between">
          {page > 1 ? (
            <Link className="btn btn-sm" href={`?page=${page - 1}${action ? `&action=${encodeURIComponent(action)}` : ""}`}>
              Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="num text-ash">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link className="btn btn-sm" href={`?page=${page + 1}${action ? `&action=${encodeURIComponent(action)}` : ""}`}>
              Older
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </Panel>
  );
}

export function AdminPasswordPanel({ username }: { username: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const { run, busy } = useAdminRun();
  const { submit, error, fields } = useSubmit("/api/admin/password", "POST", () => {
    setCurrent("");
    setNext("");
  });
  void submit;
  return (
    <Panel title="Administrator password" note={`Signed in as ${username}. Other admin sessions are ended when this changes.`}>
      <form
        className="max-w-[26rem] space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          await run("password", "/api/admin/password", "POST", { current, next }, "Password changed.");
          setCurrent("");
          setNext("");
        }}
      >
        <TextField label="Current password" type="password" value={current} autoComplete="current-password" onChange={(e) => setCurrent(e.target.value)} error={fields.current} required />
        <TextField label="New password" type="password" hint="At least 5 characters." value={next} autoComplete="new-password" onChange={(e) => setNext(e.target.value)} error={fields.next} required />
        <FormError>{error}</FormError>
        <button type="submit" disabled={busy !== null} className="btn btn-lit">
          {busy === "password" ? "Changing…" : "Change password"}
        </button>
      </form>
      <p className="mt-6 max-w-[60ch] text-sm text-ash">
        The first administrator is created from the <code>ADMIN_USERNAME</code> and{" "}
        <code>ADMIN_PASSWORD</code> environment variables when the database is first set up. Nothing
        is written into the site&apos;s code, and the password is stored only as a salted scrypt
        hash. Change it here as soon as you sign in.
      </p>
    </Panel>
  );
}
