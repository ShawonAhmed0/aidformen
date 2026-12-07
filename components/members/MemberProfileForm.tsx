"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Camera, Eye, Loader2, Lock, UserRound } from "lucide-react";
import { toast } from "sonner";

import { saveMemberProfile } from "@/lib/actions/members";
import { membershipCopy } from "@/lib/i18n/membership";
import { uploadMemberPhoto } from "@/lib/supabase/member-upload";
import {
  bloodGroups,
  memberInterests,
  sortedDistricts,
  type MemberRow,
} from "@/lib/types/members";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "./Select";

type Prefill = { full_name?: string; phone?: string; district?: string; blood_group?: string };

/**
 * The member's own profile, split the way the data is: what the ID card shows,
 * and what only the member and the administrators ever see.
 */
export function MemberProfileForm({
  locale,
  member,
  email,
  prefill,
}: {
  locale: "bn" | "en";
  member: MemberRow | null;
  email: string | null;
  /** From the sign-up, for an account whose profile was never written. */
  prefill?: Prefill;
}) {
  const t = membershipCopy[locale].profile;
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(member?.photo_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const result = await uploadMemberPhoto(file, locale);
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setPhoto(result.url);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("locale", locale);
    form.set("photo_url", photo);
    setPending(true);
    const result = await saveMemberProfile(form);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(t.saved);
    router.refresh();
  };

  const chosenInterests = new Set(member?.interests ?? []);

  return (
    <form onSubmit={submit} className="space-y-8">
      <section aria-labelledby="profile-public" className="space-y-5">
        <div>
          <h3 id="profile-public" className="flex items-center gap-2 text-base font-semibold text-ink-900">
            <Eye className="size-4 text-brand-700" aria-hidden="true" />
            {t.publicTitle}
          </h3>
          <p className="mt-1 text-sm text-ink-500">{t.publicHint}</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative size-24 shrink-0 overflow-hidden rounded-xl border border-ink-200 bg-surface-sunken">
            {photo ? (
              <Image src={photo} alt="" fill sizes="96px" className="object-cover" />
            ) : (
              <UserRound className="absolute inset-0 m-auto size-10 text-ink-300" aria-hidden="true" />
            )}
            {uploading && (
              <span className="absolute inset-0 flex items-center justify-center bg-surface/70">
                <Loader2 className="size-6 animate-spin text-brand-700" aria-hidden="true" />
              </span>
            )}
          </div>
          <div className="space-y-2">
            <span className="block text-sm font-medium text-ink-800">{t.photo}</span>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => fileInput.current?.click()}
              >
                <Camera aria-hidden="true" />
                {uploading ? t.uploading : photo ? t.photoChange : t.photoAdd}
              </Button>
              {photo && !uploading && (
                <Button type="button" variant="ghost" onClick={() => setPhoto("")}>
                  {t.photoRemove}
                </Button>
              )}
            </div>
            <p className="text-xs text-ink-500">{t.photoHelp}</p>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => void pickPhoto(event.target.files?.[0])}
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.name} required>
            {(props) => (
              <Input
                {...props}
                name="full_name"
                autoComplete="name"
                maxLength={120}
                defaultValue={member?.full_name ?? prefill?.full_name ?? ""}
              />
            )}
          </Field>
          <Field label={t.nameEn}>
            {(props) => (
              <Input {...props} name="full_name_en" maxLength={120} defaultValue={member?.full_name_en ?? ""} />
            )}
          </Field>
          <Field label={t.district}>
            {(props) => (
              <Select {...props} name="district" defaultValue={member?.district ?? prefill?.district ?? ""}>
                <option value="">{t.choose}</option>
                {sortedDistricts(locale).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d[locale]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t.bloodGroup}>
            {(props) => (
              <Select {...props} name="blood_group" defaultValue={member?.blood_group ?? prefill?.blood_group ?? ""}>
                <option value="">{t.choose}</option>
                {bloodGroups.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-ink-800">{t.interests}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {memberInterests.map((interest) => (
              <label
                key={interest.id}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-ink-200 bg-surface px-4 text-sm text-ink-700 transition-ui",
                  "hover:border-brand-300 has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800"
                )}
              >
                <input
                  type="checkbox"
                  name="interests"
                  value={interest.id}
                  defaultChecked={chosenInterests.has(interest.id)}
                  className="size-4 accent-brand-800"
                />
                {interest[locale]}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section aria-labelledby="profile-private" className="space-y-5 border-t border-ink-200 pt-8">
        <div>
          <h3 id="profile-private" className="flex items-center gap-2 text-base font-semibold text-ink-900">
            <Lock className="size-4 text-brand-700" aria-hidden="true" />
            {t.privateTitle}
          </h3>
          <p className="mt-1 text-sm text-ink-500">{t.privateHint}</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.phone} required>
            {(props) => (
              <Input
                {...props}
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                defaultValue={member?.phone ?? prefill?.phone ?? ""}
              />
            )}
          </Field>
          <Field label={t.email} helper={t.emailHelp}>
            {(props) => <Input {...props} value={email ?? ""} readOnly disabled />}
          </Field>
          <Field label={t.nid} helper={t.nidHelp} className="sm:col-span-2">
            {(props) => (
              <Input {...props} name="nid" inputMode="numeric" autoComplete="off" defaultValue={member?.nid ?? ""} />
            )}
          </Field>
          <Field label={t.address} className="sm:col-span-2">
            {(props) => (
              <Textarea {...props} name="address" rows={2} maxLength={500} defaultValue={member?.address ?? ""} />
            )}
          </Field>
        </div>
      </section>

      <Button type="submit" disabled={pending || uploading}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? t.saving : member ? t.save : t.create}
      </Button>
    </form>
  );
}
