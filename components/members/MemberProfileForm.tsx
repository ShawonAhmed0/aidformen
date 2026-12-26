"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { BriefcaseBusiness, Camera, Eye, IdCard, Loader2, Lock, UserRound } from "lucide-react";
import { toast } from "sonner";

import { saveMemberProfile } from "@/lib/actions/members";
import { membershipCopy } from "@/lib/i18n/membership";
import { createMemberClient } from "@/lib/supabase/client";
import { checkMemberFile, uploadIdDocument, uploadMemberPhoto } from "@/lib/supabase/member-upload";
import {
  bloodGroups,
  MEMBER_DOCUMENT_BUCKET,
  type IdDocumentType,
  type MemberRow,
} from "@/lib/types/members";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { IdDocumentPicker } from "./IdentityFields";
import { InvolvementFields } from "./InvolvementFields";
import { DistrictPicker } from "./DistrictPicker";
import { Select } from "./Select";

type Prefill = {
  full_name?: string;
  phone?: string;
  district?: string;
  blood_group?: string;
  profession?: string;
  profession_other?: string;
  roles?: string[];
};

/**
 * The member's own profile, split the way the data is: what the ID card shows,
 * and what only the member and the administrators ever see.
 */
export function MemberProfileForm({
  locale,
  member,
  email,
  prefill,
  photoRequired,
  cardRequired = false,
}: {
  locale: "bn" | "en";
  member: MemberRow | null;
  email: string | null;
  /** From the sign-up, for an account whose profile was never written. */
  prefill?: Prefill;
  /** Free accounts may go without one: the photo is for the ID card. */
  photoRequired: boolean;
  /** Finishing a paid sign-up: blood group, profession and proof of identity as well. */
  cardRequired?: boolean;
}) {
  const t = membershipCopy[locale].profile;
  const involvement = membershipCopy[locale].involvement;
  const identity = membershipCopy[locale].identity;
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(member?.photo_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [docType, setDocType] = useState<IdDocumentType | "">(member?.id_document_type ?? "");
  const [docPath, setDocPath] = useState(member?.id_document_path ?? "");
  const [docPicked, setDocPicked] = useState<{ name: string; preview: string | null } | null>(null);
  const [docUploading, setDocUploading] = useState(false);
  const [errors, setErrors] = useState<{
    photo?: string;
    docType?: string;
    doc?: string;
    blood?: string;
    profession?: string;
  }>({});

  const pickDocument = async (file: File) => {
    const problem = checkMemberFile(file, true, locale);
    if (problem) {
      setErrors((current) => ({ ...current, doc: problem }));
      return;
    }
    setDocUploading(true);
    const result = await uploadIdDocument(file, locale);
    setDocUploading(false);
    if (!result.ok) {
      setErrors((current) => ({ ...current, doc: result.error }));
      return;
    }
    // An upload that is replaced before saving is never on the row; drop it.
    if (docPath && docPath !== member?.id_document_path) {
      void createMemberClient().storage.from(MEMBER_DOCUMENT_BUCKET).remove([docPath]);
    }
    setErrors((current) => ({ ...current, doc: undefined }));
    setDocPath(result.path);
    setDocPicked({ name: file.name, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null });
  };

  // The document is private: open it through a short signed link.
  const viewDocument = async () => {
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    const { data } = await createMemberClient().storage.from(MEMBER_DOCUMENT_BUCKET).createSignedUrl(docPath, 300);
    if (data?.signedUrl && tab) tab.location.href = data.signedUrl;
    else tab?.close();
  };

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
    setErrors((current) => ({ ...current, photo: undefined }));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const found = {
      photo: photo || !photoRequired ? undefined : identity.errPhoto,
      blood: cardRequired && !form.get("blood_group") ? membershipCopy[locale].join.errBlood : undefined,
      profession: cardRequired && !form.get("profession") ? involvement.errProfession : undefined,
      doc: cardRequired && !docPath ? identity.errDoc : undefined,
      docType: docPath && !docType ? identity.errDocType : undefined,
    };
    setErrors(found);
    const first = Object.values(found).find(Boolean);
    if (first) {
      toast.error(first);
      return;
    }
    form.set("locale", locale);
    form.set("photo_url", photo);
    form.set("id_document_path", docPath);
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
            <span className="flex items-center gap-1.5 text-sm font-medium text-ink-700">
              {t.photo}
              {photoRequired ? (
                <span className="text-danger" aria-hidden="true">*</span>
              ) : (
                <span className="font-normal text-ink-500">{identity.optional}</span>
              )}
            </span>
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
            </div>
            <p className="text-xs text-ink-500">{t.photoHelp}</p>
            {errors.photo && (
              <p role="alert" className="text-sm text-danger">
                {errors.photo}
              </p>
            )}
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
              <DistrictPicker
                locale={locale}
                defaultValue={member?.district ?? prefill?.district ?? null}
                control={props}
              />
            )}
          </Field>
          <Field label={t.bloodGroup} required={cardRequired} error={errors.blood}>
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

      </section>

      <section aria-labelledby="profile-involvement" className="space-y-5 border-t border-ink-200 pt-8">
        <div>
          <h3 id="profile-involvement" className="flex items-center gap-2 text-base font-semibold text-ink-900">
            <BriefcaseBusiness className="size-4 text-brand-700" aria-hidden="true" />
            {involvement.title}
          </h3>
          <p className="mt-1 text-sm text-ink-500">{involvement.hint}</p>
        </div>
        <InvolvementFields
          locale={locale}
          profession={member ? member.profession : prefill?.profession}
          professionOther={member ? member.profession_other : prefill?.profession_other}
          roles={member ? member.interests : prefill?.roles}
          required={cardRequired}
          error={errors.profession}
        />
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

        <div className="space-y-4">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            <IdCard className="size-4 text-brand-700" aria-hidden="true" />
            {identity.doc}
          </h4>
          <IdDocumentPicker
            locale={locale}
            required={cardRequired}
            type={docType}
            onType={(value) => {
              setDocType(value);
              if (value) setErrors((current) => ({ ...current, docType: undefined }));
            }}
            picked={docPicked ?? (docPath ? "stored" : null)}
            busy={docUploading}
            onView={docPath ? () => void viewDocument() : undefined}
            errors={{ type: errors.docType, doc: errors.doc }}
            onPick={(file) => void pickDocument(file)}
          />
        </div>
      </section>

      <Button type="submit" disabled={pending || uploading || docUploading}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? t.saving : member ? t.save : t.create}
      </Button>
    </form>
  );
}
