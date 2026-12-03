"use client";

import { useActionState } from "react";
import { LEVELS } from "@/shared/jlpt/levels";
import { saveProfileAction } from "../actions";
import { DAILY_MINUTES, type Profile, type ProfileFormState } from "../profile";

const FIELD =
  "mt-1 min-h-12 w-full rounded-xl border border-border bg-surface px-3 text-foreground";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm font-semibold text-danger">
      {message}
    </p>
  );
}

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(
    saveProfileAction,
    { status: "idle" },
  );
  const errors = state.status === "error" ? state.fields : undefined;

  return (
    <form action={action} className="card space-y-4 p-6">
      <h2 className="text-xl font-bold">Mục tiêu học</h2>

      <div>
        <label htmlFor="targetLevel" className="font-semibold">
          Cấp độ mục tiêu
        </label>
        <select
          id="targetLevel"
          name="targetLevel"
          defaultValue={profile.targetLevel}
          aria-invalid={Boolean(errors?.targetLevel)}
          aria-describedby={errors?.targetLevel ? "targetLevel-error" : undefined}
          className={FIELD}
        >
          {LEVELS.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
        <FieldError id="targetLevel-error" message={errors?.targetLevel} />
      </div>

      <div>
        <label htmlFor="examDate" className="font-semibold">
          Ngày thi <span className="font-normal text-muted">(không bắt buộc)</span>
        </label>
        <input
          id="examDate"
          name="examDate"
          type="date"
          defaultValue={profile.examDate ?? ""}
          aria-invalid={Boolean(errors?.examDate)}
          aria-describedby={errors?.examDate ? "examDate-error" : undefined}
          className={FIELD}
        />
        <FieldError id="examDate-error" message={errors?.examDate} />
      </div>

      <div>
        <label htmlFor="dailyMinutes" className="font-semibold">
          Số phút học mỗi ngày
        </label>
        <input
          id="dailyMinutes"
          name="dailyMinutes"
          type="number"
          inputMode="numeric"
          min={DAILY_MINUTES.min}
          max={DAILY_MINUTES.max}
          defaultValue={profile.dailyMinutes}
          aria-invalid={Boolean(errors?.dailyMinutes)}
          aria-describedby={errors?.dailyMinutes ? "dailyMinutes-error" : undefined}
          className={FIELD}
        />
        <FieldError id="dailyMinutes-error" message={errors?.dailyMinutes} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Đang lưu…" : "Lưu mục tiêu"}
        </button>
        <p role="status" aria-live="polite" className="text-sm font-semibold">
          {state.status === "saved" && (
            <span className="text-success">Đã lưu.</span>
          )}
          {state.status === "error" && (
            <span className="text-danger">{state.message}</span>
          )}
        </p>
      </div>
    </form>
  );
}
