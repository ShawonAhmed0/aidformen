"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { MUST_CHANGE_PASSWORD, STAFF_PASSWORD_MIN } from "@/lib/auth/staff";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAdminLocale } from "./AdminLocale";

const copy = {
  bn: {
    password: "নতুন পাসওয়ার্ড",
    confirm: "আবার লিখুন",
    help: `অন্তত ${STAFF_PASSWORD_MIN} অক্ষর। অস্থায়ী পাসওয়ার্ডটি আর ব্যবহার করবেন না।`,
    short: `পাসওয়ার্ড অন্তত ${STAFF_PASSWORD_MIN} অক্ষরের হতে হবে।`,
    mismatch: "দুটি পাসওয়ার্ড মেলেনি।",
    same: "নতুন পাসওয়ার্ড আগেরটির মতো হতে পারবে না।",
    failed: "পাসওয়ার্ড বদলানো যায়নি। আবার চেষ্টা করুন।",
    save: "পাসওয়ার্ড সংরক্ষণ করুন",
    saving: "সংরক্ষণ হচ্ছে…",
    saved: "পাসওয়ার্ড বদলানো হয়েছে।",
    show: "পাসওয়ার্ড দেখান",
    hide: "পাসওয়ার্ড লুকান",
  },
  en: {
    password: "New password",
    confirm: "Type it again",
    help: `At least ${STAFF_PASSWORD_MIN} characters. Stop using the temporary one.`,
    short: `The password needs at least ${STAFF_PASSWORD_MIN} characters.`,
    mismatch: "The two passwords don't match.",
    same: "The new password can't be the same as the old one.",
    failed: "The password could not be changed. Please try again.",
    save: "Save password",
    saving: "Saving…",
    saved: "Password changed.",
    show: "Show password",
    hide: "Hide password",
  },
};

/** Also clears the "must change password" flag a superadmin-created account starts with. */
export function StaffPasswordForm({ home }: { home: string }) {
  const t = copy[useAdminLocale()];
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<"short" | "mismatch" | "same" | "failed">();
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < STAFF_PASSWORD_MIN) return setError("short");
    if (password !== confirm) return setError("mismatch");
    setError(undefined);
    setPending(true);

    const { error: updateError } = await createClient().auth.updateUser({
      password,
      data: { [MUST_CHANGE_PASSWORD]: false },
    });
    setPending(false);

    if (updateError) {
      setError(updateError.code === "same_password" ? "same" : "failed");
      return;
    }
    toast.success(t.saved);
    router.replace(home);
    router.refresh();
  };

  const toggle = (
    <button
      type="button"
      onClick={() => setShow((v) => !v)}
      aria-label={show ? t.hide : t.show}
      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-500 transition-ui hover:text-ink-800"
    >
      {show ? <EyeOff className="size-[18px]" aria-hidden="true" /> : <Eye className="size-[18px]" aria-hidden="true" />}
    </button>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field
        label={t.password}
        icon={KeyRound}
        required
        helper={t.help}
        error={error === "short" || error === "same" ? t[error] : undefined}
      >
        {(props) => (
          <div className="relative">
            <Input
              {...props}
              type={show ? "text" : "password"}
              autoComplete="new-password"
              maxLength={72}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="pr-11"
            />
            {toggle}
          </div>
        )}
      </Field>
      <Field label={t.confirm} icon={KeyRound} required error={error === "mismatch" ? t.mismatch : undefined}>
        {(props) => (
          <Input
            {...props}
            type={show ? "text" : "password"}
            autoComplete="new-password"
            maxLength={72}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
        )}
      </Field>
      {error === "failed" && (
        <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
          {t.failed}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? t.saving : t.save}
      </Button>
    </form>
  );
}
