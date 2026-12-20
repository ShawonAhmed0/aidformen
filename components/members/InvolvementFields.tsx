"use client";

import { useState } from "react";
import { BriefcaseBusiness, PenLine } from "lucide-react";

import { membershipCopy } from "@/lib/i18n/membership";
import { memberRoles, PROFESSION_OTHER_MAX, professions } from "@/lib/types/members";
import { cn } from "@/lib/utils";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "./Select";

type Lang = "bn" | "en";

/** Profession, plus the box to name it when it is "Other". */
export function ProfessionField({
  locale,
  profession,
  professionOther,
  required = false,
  icons = true,
  error,
  otherError,
}: {
  locale: Lang;
  profession?: string | null;
  professionOther?: string | null;
  required?: boolean;
  icons?: boolean;
  error?: string;
  otherError?: string;
}) {
  const t = membershipCopy[locale].involvement;
  const [current, setCurrent] = useState(profession ?? "");

  return (
    <div className="space-y-5">
      <Field label={t.profession} icon={icons ? BriefcaseBusiness : undefined} required={required} error={error}>
        {(props) => (
          <Select
            {...props}
            name="profession"
            defaultValue={profession ?? ""}
            onChange={(event) => setCurrent(event.target.value)}
          >
            <option value="">{t.choose}</option>
            {professions.map((p) => (
              <option key={p.id} value={p.id}>
                {p[locale]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      {/* "Other" says nothing on its own; the member names it. Unmounted
          otherwise, so a stale entry is never submitted. */}
      {current === "other" && (
        <Field label={t.other} icon={icons ? PenLine : undefined} helper={t.otherHelp} required error={otherError}>
          {(props) => (
            <Input
              {...props}
              name="profession_other"
              maxLength={PROFESSION_OTHER_MAX}
              autoComplete="organization-title"
              defaultValue={professionOther ?? ""}
            />
          )}
        </Field>
      )}
    </div>
  );
}

/** The member roles as tick-box chips. */
export function RoleChips({ locale, roles }: { locale: Lang; roles?: readonly string[] | null }) {
  const t = membershipCopy[locale].involvement;
  const chosen = new Set(roles ?? []);

  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink-700">{t.roles}</legend>
      <p className="mt-0.5 text-xs text-ink-500">{t.rolesHelp}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {memberRoles.map((role) => (
          <label
            key={role.id}
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-ink-200 bg-surface px-4 text-sm text-ink-700 transition-ui",
              "hover:border-brand-300 has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800"
            )}
          >
            <input
              type="checkbox"
              name="roles"
              value={role.id}
              defaultChecked={chosen.has(role.id)}
              className="size-4 accent-brand-800"
            />
            {role[locale]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Profession and member roles together, as the profile form shows them (the
 * join form places the two apart). What the admin member list sorts people
 * by: the tags (priority follow-up, media lead, researcher) are worked out
 * from these two answers.
 */
export function InvolvementFields({
  locale,
  profession,
  professionOther,
  roles,
  required,
  error,
}: {
  locale: Lang;
  profession?: string | null;
  professionOther?: string | null;
  roles?: readonly string[] | null;
  /** Both about the profession. */
  required?: boolean;
  error?: string;
}) {
  return (
    <div className="space-y-5">
      <ProfessionField
        locale={locale}
        profession={profession}
        professionOther={professionOther}
        required={required}
        error={error}
      />
      <RoleChips locale={locale} roles={roles} />
    </div>
  );
}
