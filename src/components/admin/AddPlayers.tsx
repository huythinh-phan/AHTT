"use client";

import { useState, type ChangeEvent } from "react";

import { ActionForm } from "@/components/ui/ActionForm";
import { Field, inputClass } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/button";
import {
  cleanText,
  nameKey,
  normalizePhone,
  readRegistrations,
  type ImportError,
  type ImportIssue,
  type ImportRow,
} from "@/domain/import";
import type { FormAction } from "@/lib/action-state";

export type KnownPlayer = { id: string; fullName: string; rank: string | null };

type Props = {
  action: FormAction;
  known: KnownPlayer[];
  /** Players already in this tournament. */
  registeredIds: string[];
};

const ISSUE_TEXT: Record<ImportIssue, string> = {
  NAME_MISSING: "Thiếu họ tên, không thêm được.",
  PHONE_INVALID: "Số điện thoại chưa đúng, sẽ để trống.",
  DUPLICATE_PHONE: "Trùng số điện thoại với dòng trên.",
  DUPLICATE_NAME: "Trùng tên với dòng trên.",
};
const ERROR_TEXT: Record<ImportError, string> = {
  EMPTY_FILE: "File không có dòng VĐV nào.",
  NAME_COLUMN_MISSING: "Không thấy cột họ tên. Đặt tên cột là “Họ tên”.",
  PHONE_COLUMN_MISSING: "Không thấy cột số điện thoại. Đặt tên cột là “SĐT”.",
};
const ALREADY_IN = "Đã có người cùng tên trong giải này.";

/** Players who may be the same person, judged by name. The admin decides (A-13). */
function findSameName(fullName: string, known: KnownPlayer[], registeredIds: string[]) {
  const key = nameKey(fullName);
  const same = key ? known.filter((p) => nameKey(p.fullName) === key) : [];
  return {
    candidates: same.filter((p) => !registeredIds.includes(p.id)),
    alreadyIn: same.some((p) => registeredIds.includes(p.id)),
  };
}

type PlayerSelectProps = {
  label: string;
  candidates: KnownPlayer[];
  /** Existing player id, or "" for a new player. */
  value: string;
  onChange: (id: string) => void;
};

function PlayerSelect({ label, candidates, value, onChange }: PlayerSelectProps) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputClass} w-auto! max-w-full`}
    >
      {candidates.map((p) => (
        <option key={p.id} value={p.id}>
          Người cũ: {p.fullName}
          {p.rank && `, hạng ${p.rank}`}
        </option>
      ))}
      <option value="">Người mới, trùng tên</option>
    </select>
  );
}

type Draft = ImportRow & { include: boolean; playerId: string };

const toRows = (drafts: Draft[]) =>
  JSON.stringify(
    drafts
      .filter((d) => d.include)
      .map(({ fullName, phone, cluster, playerId }) => ({
        fullName,
        phone,
        cluster,
        playerId: playerId || null,
      })),
  );

export function ImportCsv({ action, known, registeredIds }: Props) {
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const result = readRegistrations(await file.text());
    input.value = ""; // Lets the same file be chosen again after it is fixed.
    if (!result.ok) {
      setDrafts(null);
      setMessage({ text: ERROR_TEXT[result.error], error: true });
      return;
    }
    setMessage(null);
    setDrafts(
      result.rows.map((row) => {
        const { candidates, alreadyIn } = findSameName(row.fullName, known, registeredIds);
        return {
          ...row,
          include: !alreadyIn && row.issues.every((issue) => issue === "PHONE_INVALID"),
          playerId: candidates.length === 1 ? candidates[0]!.id : "",
        };
      }),
    );
  }

  const change = (line: number, patch: Partial<Draft>) =>
    setDrafts((list) => list && list.map((d) => (d.line === line ? { ...d, ...patch } : d)));

  const count = drafts?.filter((d) => d.include).length ?? 0;
  return (
    <div className="flex flex-col items-start gap-4">
      <label
        className={`${buttonClass.secondary} cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-ball`}
      >
        Chọn file CSV
        <input type="file" accept=".csv,text/csv" onChange={readFile} className="sr-only" />
      </label>
      <p className="max-w-prose text-sm text-ink-soft">
        Trong Google Trang tính, chọn Tệp, Tải xuống, Giá trị được phân tách bằng dấu phẩy. File cần
        cột Họ tên và SĐT, có thể thêm Cụm nhà.
      </p>
      <p
        role="status"
        className={`font-semibold empty:hidden ${message?.error ? "text-rubber" : "text-table"}`}
      >
        {message?.text}
      </p>
      {drafts && (
        <ActionForm
          action={async (previous, form) => {
            const state = await action(previous, form);
            if (state.status === "success") {
              setDrafts(null);
              setMessage({ text: state.message ?? "Đã thêm.", error: false });
            }
            return state;
          }}
          submitLabel={`Thêm ${count} VĐV`}
          pendingLabel="Đang thêm…"
          disabled={count === 0}
          className="flex w-full flex-col items-start gap-4"
        >
          <input type="hidden" name="rows" value={toRows(drafts)} />
          <ul className="w-full">
            {drafts.map((d) => {
              const { candidates, alreadyIn } = findSameName(d.fullName, known, registeredIds);
              const notes = d.issues.map((i) => ISSUE_TEXT[i]);
              if (alreadyIn) notes.push(ALREADY_IN);
              return (
                <li
                  key={d.line}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-net py-2"
                >
                  <label className="flex min-h-11 min-w-56 flex-1 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={d.include}
                      disabled={!d.fullName}
                      onChange={(e) => change(d.line, { include: e.target.checked })}
                      className="size-5 accent-table"
                    />
                    <span>
                      <span className="block font-semibold">
                        {d.fullName || `Dòng ${d.line} không có tên`}
                      </span>
                      <span className="block text-sm text-ink-soft">
                        {d.phone ? "Có số điện thoại" : "Không có số điện thoại"}
                        {d.cluster && `, ${d.cluster}`}
                      </span>
                    </span>
                  </label>
                  {candidates.length > 0 && (
                    <PlayerSelect
                      label={`Danh bạ cho ${d.fullName}`}
                      candidates={candidates}
                      value={d.playerId}
                      onChange={(playerId) => change(d.line, { playerId })}
                    />
                  )}
                  {notes.length > 0 && (
                    <p className="w-full text-sm font-semibold text-rubber">{notes.join(" ")}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </ActionForm>
      )}
    </div>
  );
}

const EMPTY = { fullName: "", phone: "", cluster: "" };

export function AddOne({ action, known, registeredIds }: Props) {
  const [values, setValues] = useState(EMPTY);
  const [choice, setChoice] = useState<string | null>(null);
  const { candidates, alreadyIn } = findSameName(values.fullName, known, registeredIds);
  const suggested = candidates.length === 1 ? candidates[0]!.id : "";
  const playerId = candidates.length > 0 ? (choice ?? suggested) : "";
  const phoneError =
    values.phone.trim() && !normalizePhone(values.phone)
      ? "Số điện thoại gồm 10 số, ví dụ 0900000000."
      : undefined;
  const set = (key: keyof typeof EMPTY) => (event: ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [key]: event.target.value }));
    if (key === "fullName") setChoice(null);
  };
  const row = {
    fullName: values.fullName,
    phone: values.phone.trim() || null,
    cluster: values.cluster.trim() || null,
    playerId: playerId || null,
  };

  return (
    <ActionForm
      action={async (previous, form) => {
        const state = await action(previous, form);
        if (state.status === "success") {
          setValues(EMPTY);
          setChoice(null);
        }
        return state;
      }}
      submitLabel="Thêm VĐV"
      pendingLabel="Đang thêm…"
      disabled={!cleanText(values.fullName) || Boolean(phoneError)}
      className="flex w-full flex-col items-start gap-4"
    >
      <input type="hidden" name="rows" value={JSON.stringify([row])} />
      <div className="grid w-full gap-4 sm:grid-cols-3">
        <Field name="new_full_name" label="Họ tên đầy đủ" hint={alreadyIn ? ALREADY_IN : undefined}>
          {(c) => (
            <input {...c} value={values.fullName} onChange={set("fullName")} autoComplete="off" />
          )}
        </Field>
        <Field name="new_phone" label="Số điện thoại" error={phoneError}>
          {(c) => (
            <input
              {...c}
              value={values.phone}
              onChange={set("phone")}
              inputMode="tel"
              autoComplete="off"
            />
          )}
        </Field>
        <Field name="new_cluster" label="Cụm nhà">
          {(c) => (
            <input {...c} value={values.cluster} onChange={set("cluster")} autoComplete="off" />
          )}
        </Field>
      </div>
      {candidates.length > 0 && (
        <PlayerSelect
          label="Chọn người trong danh bạ"
          candidates={candidates}
          value={playerId}
          onChange={setChoice}
        />
      )}
    </ActionForm>
  );
}
