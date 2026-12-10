"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  PenLine,
  Search,
  ShieldCheck,
  User,
  UserPlus,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";

import {
  createStaffAccount,
  reviewStaffCandidate,
  setStaffRole,
  type StaffAccessError,
  type StaffCandidate,
} from "@/lib/actions/admin-access";
import { ADMIN_EMAIL_MAX_LENGTH } from "@/lib/auth/admin-access.mjs";
import { STAFF_PASSWORD_MIN, type StaffRole } from "@/lib/auth/staff";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAdminLocale } from "./AdminLocale";

export type StaffAccount = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: StaffRole;
  is_superadmin: boolean;
};

const copy = {
  bn: {
    errors: {
      unauthorized: "শুধু সুপার অ্যাডমিন স্টাফ অ্যাক্সেস পরিচালনা করতে পারেন।",
      required: "ইমেইল ঠিকানা লিখুন।",
      invalid: "একটি সঠিক ইমেইল ঠিকানা লিখুন।",
      name: "পূর্ণ নাম লিখুন (অন্তত ২ অক্ষর)।",
      password: `অস্থায়ী পাসওয়ার্ড অন্তত ${STAFF_PASSWORD_MIN} অক্ষরের হতে হবে।`,
      role: "ভূমিকা বেছে নিন।",
      exists: "এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। নিচের “বিদ্যমান অ্যাকাউন্টে অ্যাক্সেস দিন” অংশ থেকে ভূমিকা দিন।",
      not_found: "এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। উপরের ফর্ম দিয়ে নতুন অ্যাকাউন্ট তৈরি করুন।",
      self: "নিজের অ্যাক্সেস বদলানো যায় না।",
      superadmin: "সুপার অ্যাডমিনের অ্যাক্সেস এখান থেকে বদলানো যায় না।",
      no_service_key:
        "অ্যাকাউন্ট তৈরির জন্য সার্ভারে SUPABASE_SERVICE_ROLE_KEY সেট করা নেই। ডেভেলপারকে জানান।",
      failed: "কাজটি করা যায়নি। আবার চেষ্টা করুন।",
    },
    roles: { superadmin: "সুপার অ্যাডমিন", admin: "অ্যাডমিন", editor: "এডিটর", member: "সাধারণ অ্যাকাউন্ট" },
    roleHelp: {
      admin: "পুরো অ্যাডমিন প্যানেল: সদস্য, পেমেন্ট, চ্যাট, সেটিংস, পোস্ট — সব।",
      editor: "শুধু মিডিয়া সেন্টার ও গবেষণার পোস্ট লেখা, প্রকাশ ও সম্পাদনা।",
    },
    createTitle: "নতুন স্টাফ অ্যাকাউন্ট",
    createBody:
      "নাম, ইমেইল ও একটি অস্থায়ী পাসওয়ার্ড দিন। প্রথমবার লগইনের পর তাঁকে নিজের পাসওয়ার্ড বেছে নিতে হবে।",
    name: "পূর্ণ নাম",
    email: "ইমেইল",
    password: "অস্থায়ী পাসওয়ার্ড",
    passwordHelp: `অন্তত ${STAFF_PASSWORD_MIN} অক্ষর। ব্যক্তিগতভাবে পাঠান, গ্রুপে নয়।`,
    generate: "তৈরি করুন",
    show: "পাসওয়ার্ড দেখান",
    hide: "পাসওয়ার্ড লুকান",
    role: "ভূমিকা",
    create: "অ্যাকাউন্ট তৈরি করুন",
    creating: "তৈরি হচ্ছে…",
    created: (email: string) => `${email} অ্যাকাউন্ট তৈরি হয়েছে।`,
    shareTitle: "লগইনের তথ্য পাঠান",
    shareBody: "এই ইমেইল ও পাসওয়ার্ড তাঁকে ব্যক্তিগতভাবে দিন। এই বার্তা বন্ধ করলে পাসওয়ার্ড আর দেখা যাবে না।",
    copy: "কপি করুন",
    copied: "কপি হয়েছে",
    done: "ঠিক আছে",
    existingTitle: "বিদ্যমান অ্যাকাউন্টে অ্যাক্সেস দিন",
    existingBody: "যিনি আগে থেকেই সাইটে নিবন্ধিত (যেমন একজন সদস্য), তাঁকে ইমেইল দিয়ে খুঁজে ভূমিকা দিন।",
    find: "খুঁজুন",
    finding: "খোঁজা হচ্ছে…",
    current: "বর্তমান ভূমিকা",
    makeAdmin: "অ্যাডমিন করুন",
    makeEditor: "এডিটর করুন",
    cancel: "বাতিল",
    unnamed: "নামহীন অ্যাকাউন্ট",
    staffTitle: "স্টাফ",
    you: " (আপনি)",
    change: "ভূমিকা বদলান",
    remove: "অ্যাক্সেস সরান",
    confirmRemove: (name: string) => `${name}-এর অ্যাডমিন প্যানেলের অ্যাক্সেস সরাবেন? অ্যাকাউন্টটি থাকবে, শুধু অ্যাক্সেস যাবে।`,
    updated: "অ্যাক্সেস আপডেট হয়েছে।",
    removed: "অ্যাক্সেস সরানো হয়েছে।",
    note: "সুপার অ্যাডমিন যোগ বা সরানো যায় শুধু ডাটাবেস থেকে, ডেভেলপারের মাধ্যমে।",
  },
  en: {
    errors: {
      unauthorized: "Only a superadmin can manage staff access.",
      required: "Enter an email address.",
      invalid: "Enter a valid email address.",
      name: "Enter the full name (at least 2 characters).",
      password: `The temporary password needs at least ${STAFF_PASSWORD_MIN} characters.`,
      role: "Choose a role.",
      exists: "That email already has an account. Give it a role under “Give an existing account access” below.",
      not_found: "No account uses that email. Create a new one with the form above.",
      self: "You can't change your own access.",
      superadmin: "A superadmin's access can't be changed here.",
      no_service_key:
        "Creating accounts needs SUPABASE_SERVICE_ROLE_KEY on the server. Tell the developer.",
      failed: "That didn't work. Please try again.",
    },
    roles: { superadmin: "Superadmin", admin: "Admin", editor: "Editor", member: "Regular account" },
    roleHelp: {
      admin: "The whole admin panel: members, payments, chats, settings, posts — everything.",
      editor: "Only writing, publishing and editing Media Center and Research posts.",
    },
    createTitle: "New staff account",
    createBody:
      "Enter a name, email and a temporary password. They must choose their own password after first signing in.",
    name: "Full name",
    email: "Email",
    password: "Temporary password",
    passwordHelp: `At least ${STAFF_PASSWORD_MIN} characters. Send it privately, not in a group.`,
    generate: "Generate",
    show: "Show password",
    hide: "Hide password",
    role: "Role",
    create: "Create account",
    creating: "Creating…",
    created: (email: string) => `Account created for ${email}.`,
    shareTitle: "Send the sign-in details",
    shareBody: "Give them this email and password privately. Once you close this, the password can't be shown again.",
    copy: "Copy",
    copied: "Copied",
    done: "Done",
    existingTitle: "Give an existing account access",
    existingBody: "For someone already registered on the site (a member, say): find them by email and give them a role.",
    find: "Find",
    finding: "Searching…",
    current: "Current role",
    makeAdmin: "Make admin",
    makeEditor: "Make editor",
    cancel: "Cancel",
    unnamed: "Unnamed account",
    staffTitle: "Staff",
    you: " (you)",
    change: "Change role",
    remove: "Remove access",
    confirmRemove: (name: string) => `Remove ${name}'s access to the admin panel? The account stays; only the access goes.`,
    updated: "Access updated.",
    removed: "Access removed.",
    note: "Superadmins are added or removed only in the database, by the developer.",
  },
};

type T = (typeof copy)["en"];

// No look-alikes (0/O, 1/l/I), so it survives being read out over the phone.
const ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generatePassword(length = 14) {
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(bytes, (n) => ALPHABET[n % ALPHABET.length]).join("");
}

function Avatar({ url, size }: { url: string | null; size: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-brand-700",
        size === "sm" ? "size-10" : "size-12"
      )}
    >
      {url ? (
        <Image src={url} alt="" fill unoptimized sizes="48px" className="object-cover" />
      ) : (
        <User className="size-4" aria-hidden="true" />
      )}
    </span>
  );
}

function RolePicker({ t, value, onChange }: { t: T; value: StaffRole; onChange: (role: StaffRole) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink-800">{t.role}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["editor", "admin"] as const).map((role) => (
          <label
            key={role}
            className={cn(
              "flex cursor-pointer gap-3 rounded-xl border p-3.5 transition-ui",
              value === role ? "border-brand-700 bg-brand-50" : "border-ink-200 hover:border-ink-300"
            )}
          >
            <input
              type="radio"
              name="role"
              value={role}
              checked={value === role}
              onChange={() => onChange(role)}
              className="mt-1 size-4 accent-brand-700"
            />
            <span>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                {role === "admin" ? (
                  <ShieldCheck className="size-4 text-brand-700" aria-hidden="true" />
                ) : (
                  <PenLine className="size-4 text-brand-700" aria-hidden="true" />
                )}
                {t.roles[role]}
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-ink-600">{t.roleHelp[role]}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ErrorNote({ text }: { text: string }) {
  return (
    <p role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
      {text}
    </p>
  );
}

export function StaffAccessManager({
  currentUserId,
  staff,
}: {
  currentUserId: string;
  staff: StaffAccount[];
}) {
  const router = useRouter();
  const t = copy[useAdminLocale()];
  const [pending, startTransition] = useTransition();

  // --- create -------------------------------------------------------------
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<StaffRole>("editor");
  const [createError, setCreateError] = useState<StaffAccessError>();
  const [createdLogin, setCreatedLogin] = useState<{ email: string; password: string }>();

  const create = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreateError(undefined);
    const form = new FormData();
    form.set("full_name", name);
    form.set("email", email);
    form.set("password", password);
    form.set("role", role);
    startTransition(async () => {
      const result = await createStaffAccount(form);
      if (!result.ok) {
        setCreateError(result.code);
        return;
      }
      setCreatedLogin({ email: email.trim().toLowerCase(), password });
      setName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
      router.refresh();
    });
  };

  const copyLogin = async () => {
    if (!createdLogin) return;
    await navigator.clipboard.writeText(`${createdLogin.email}\n${createdLogin.password}`);
    toast.success(t.copied);
  };

  // --- existing account ---------------------------------------------------
  const [lookupEmail, setLookupEmail] = useState("");
  const [candidate, setCandidate] = useState<StaffCandidate>();
  const [lookupError, setLookupError] = useState<StaffAccessError>();

  const find = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLookupError(undefined);
    setCandidate(undefined);
    const form = new FormData();
    form.set("email", lookupEmail);
    startTransition(async () => {
      const result = await reviewStaffCandidate(form);
      if (!result.ok || !result.data) {
        setLookupError(result.ok ? "failed" : result.code);
        return;
      }
      setCandidate(result.data);
    });
  };

  // --- role changes (existing account or staff list) ----------------------
  const [listError, setListError] = useState<StaffAccessError>();

  const applyRole = (userId: string, next: StaffRole | "member", after?: () => void) => {
    const form = new FormData();
    form.set("user_id", userId);
    form.set("role", next);
    startTransition(async () => {
      const result = await setStaffRole(form);
      if (!result.ok) {
        setListError(result.code);
        setLookupError(result.code);
        return;
      }
      setListError(undefined);
      toast.success(next === "member" ? t.removed : t.updated);
      after?.();
      router.refresh();
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
      <div className="space-y-6">
        <Card padded="lg" elevation="sm">
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-800">
              <UserPlus className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-xl font-semibold text-ink-900">{t.createTitle}</h2>
              <p className="mt-1 text-sm leading-6 text-ink-600">{t.createBody}</p>
            </div>
          </div>

          {createdLogin ? (
            <div role="status" className="mt-6 space-y-4 rounded-xl border border-success-line bg-success-soft p-4 sm:p-5">
              <p className="flex items-center gap-2 font-semibold text-success">
                <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                {t.created(createdLogin.email)}
              </p>
              <div>
                <p className="text-sm font-medium text-ink-900">{t.shareTitle}</p>
                <p className="mt-0.5 text-sm text-ink-700">{t.shareBody}</p>
              </div>
              <dl className="grid gap-1 rounded-lg bg-surface px-4 py-3 font-mono text-sm text-ink-900">
                <div className="flex gap-2">
                  <dt className="sr-only">{t.email}</dt>
                  <dd className="break-all">{createdLogin.email}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="sr-only">{t.password}</dt>
                  <dd className="break-all">{createdLogin.password}</dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={() => void copyLogin()}>
                  <Copy aria-hidden="true" />
                  {t.copy}
                </Button>
                <Button type="button" onClick={() => setCreatedLogin(undefined)}>
                  {t.done}
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={create} noValidate className="mt-6 space-y-5">
              <Field label={t.name} icon={User} required error={createError === "name" ? t.errors.name : undefined}>
                {(props) => (
                  <Input
                    {...props}
                    name="full_name"
                    autoComplete="off"
                    maxLength={120}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                )}
              </Field>
              <Field
                label={t.email}
                icon={Mail}
                required
                error={
                  createError === "required" || createError === "invalid" ? t.errors[createError] : undefined
                }
              >
                {(props) => (
                  <Input
                    {...props}
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="off"
                    maxLength={ADMIN_EMAIL_MAX_LENGTH}
                    placeholder="person@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                )}
              </Field>
              <Field
                label={t.password}
                icon={KeyRound}
                required
                helper={t.passwordHelp}
                error={createError === "password" ? t.errors.password : undefined}
              >
                {(props) => (
                  <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Input
                        {...props}
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        maxLength={72}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className="pr-11 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? t.hide : t.show}
                        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-500 transition-ui hover:text-ink-800"
                      >
                        {showPassword ? (
                          <EyeOff className="size-[18px]" aria-hidden="true" />
                        ) : (
                          <Eye className="size-[18px]" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setPassword(generatePassword());
                        setShowPassword(true);
                      }}
                    >
                      <Wand2 aria-hidden="true" />
                      {t.generate}
                    </Button>
                  </div>
                )}
              </Field>

              <RolePicker t={t} value={role} onChange={setRole} />

              {createError && !["name", "required", "invalid", "password"].includes(createError) && (
                <ErrorNote text={t.errors[createError]} />
              )}

              <Button type="submit" disabled={pending} className="w-full sm:w-auto">
                {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
                {pending ? t.creating : t.create}
              </Button>
            </form>
          )}
        </Card>

        <Card padded="lg" elevation="xs">
          <h2 className="text-lg font-semibold text-ink-900">{t.existingTitle}</h2>
          <p className="mt-1 text-sm leading-6 text-ink-600">{t.existingBody}</p>

          <form onSubmit={find} noValidate className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Field label={t.email} icon={Mail}>
                {(props) => (
                  <Input
                    {...props}
                    name="lookup_email"
                    type="email"
                    inputMode="email"
                    autoComplete="off"
                    maxLength={ADMIN_EMAIL_MAX_LENGTH}
                    value={lookupEmail}
                    onChange={(event) => {
                      setLookupEmail(event.target.value);
                      setCandidate(undefined);
                      setLookupError(undefined);
                    }}
                  />
                )}
              </Field>
            </div>
            <Button type="submit" variant="outline" disabled={pending}>
              {pending && !candidate ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Search aria-hidden="true" />
              )}
              {t.find}
            </Button>
          </form>

          {lookupError && (
            <div className="mt-4">
              <ErrorNote text={t.errors[lookupError]} />
            </div>
          )}

          {candidate && (
            <div className="mt-5 rounded-xl border border-brand-200 bg-brand-50/60 p-4">
              <div className="flex items-center gap-3">
                <Avatar url={candidate.avatarUrl} size="md" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-900">{candidate.fullName || t.unnamed}</p>
                  <p className="truncate text-sm text-ink-600">{candidate.email}</p>
                  <p className="mt-1 text-xs text-ink-600">
                    {t.current}:{" "}
                    <span className="font-semibold text-ink-800">
                      {t.roles[candidate.isSuperadmin ? "superadmin" : candidate.role]}
                    </span>
                  </p>
                </div>
              </div>
              {!candidate.isSuperadmin && candidate.userId !== currentUserId && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {candidate.role !== "editor" && (
                    <Button
                      type="button"
                      disabled={pending}
                      onClick={() => applyRole(candidate.userId, "editor", () => setCandidate(undefined))}
                    >
                      <PenLine aria-hidden="true" />
                      {t.makeEditor}
                    </Button>
                  )}
                  {candidate.role !== "admin" && (
                    <Button
                      type="button"
                      variant={candidate.role === "editor" ? "primary" : "outline"}
                      disabled={pending}
                      onClick={() => applyRole(candidate.userId, "admin", () => setCandidate(undefined))}
                    >
                      <ShieldCheck aria-hidden="true" />
                      {t.makeAdmin}
                    </Button>
                  )}
                  <Button type="button" variant="ghost" onClick={() => setCandidate(undefined)}>
                    {t.cancel}
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      <Card padded="md" elevation="xs" className="self-start">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink-900">{t.staffTitle}</h2>
          <Badge tone="neutral" size="sm">
            {staff.length}
          </Badge>
        </div>

        {listError && (
          <div className="mt-4">
            <ErrorNote text={t.errors[listError]} />
          </div>
        )}

        <ul className="mt-4 divide-y divide-ink-100">
          {staff.map((person) => {
            const editable = !person.is_superadmin && person.id !== currentUserId;
            const label = person.full_name || person.email;
            return (
              <li key={person.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <Avatar url={person.avatar_url} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">
                      {person.full_name || t.unnamed}
                      {person.id === currentUserId ? t.you : ""}
                    </p>
                    <p className="truncate text-xs text-ink-500">{person.email}</p>
                  </div>
                  <Badge
                    tone={person.is_superadmin ? "accent" : person.role === "admin" ? "brand" : "neutral"}
                    size="sm"
                  >
                    {t.roles[person.is_superadmin ? "superadmin" : person.role]}
                  </Badge>
                </div>
                {editable && (
                  <div className="mt-2 flex flex-wrap gap-1 pl-13">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() => applyRole(person.id, person.role === "admin" ? "editor" : "admin")}
                    >
                      {person.role === "admin" ? t.makeEditor : t.makeAdmin}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      className="text-danger hover:bg-danger-soft hover:text-danger"
                      onClick={() => {
                        if (window.confirm(t.confirmRemove(label))) applyRole(person.id, "member");
                      }}
                    >
                      {t.remove}
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <p className="mt-5 rounded-lg bg-surface-sunken px-4 py-3 text-xs leading-5 text-ink-600">{t.note}</p>
      </Card>
    </div>
  );
}
