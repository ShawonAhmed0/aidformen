"use client";

import { BriefcaseBusiness } from "lucide-react";

import { membershipCopy } from "@/lib/i18n/membership";
import { memberRoles, professions } from "@/lib/types/members";
import { cn } from "@/lib/utils";
import { Field } from "@/components/ui/field";
import { Select } from "./Select";

/**
 * Profession and member roles, shared by the join form and the profile form.
 * What the admin member list sorts people by: the tags (priority follow-up,
 * media lead, researcher) are worked out from these two answers.
 */
export function InvolvementFields({
  locale,
  profession,
  roles,
  requireProfession = false,
  error,
}: {
  locale: "bn" | "en";
  profession?: string | null;
  roles?: readonly string[] | null;
  requireProfession?: boolean;
  error?: string;
}) {
  const t = membershipCopy[locale].involvement;
  const chosen = new Set(roles ?? []);

  return (
    <div className="space-y-5">
      <Field label={t.profession} icon={BriefcaseBusiness} required={requireProfession} error={error}>
        {(props) => (
          <Select {...props} name="profession" defaultValue={profession ?? ""}>
            <option value="">{t.choose}</option>
            {professions.map((p) => (
              <option key={p.id} value={p.id}>
                {p[locale]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <fieldset>
        <legend className="text-sm font-medium text-ink-800">{t.roles}</legend>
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
    </div>
  );
}
