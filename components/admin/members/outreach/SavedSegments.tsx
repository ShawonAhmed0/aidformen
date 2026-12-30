"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { useAdminLocale } from "@/components/admin/AdminLocale";
import { Button } from "@/components/ui/button";
import { deleteSegment, saveSegment } from "@/lib/actions/outreach";
import type { SavedSegment } from "@/lib/types/outreach";
import { cn } from "@/lib/utils";

const copy = {
  bn: {
    title: "সংরক্ষিত তালিকা",
    none: "এখনো কোনো তালিকা সংরক্ষণ করা হয়নি। ছাঁকনি দিয়ে তালিকা বানিয়ে নাম দিয়ে রাখুন।",
    name: "এই ছাঁকনির নাম",
    placeholder: "যেমন: ঢাকার দাতা",
    save: "সংরক্ষণ",
    saved: "তালিকা সংরক্ষিত হয়েছে।",
    remove: (name: string) => `“${name}” তালিকা মুছুন`,
    confirm: (name: string) => `“${name}” তালিকাটি মুছবেন? সদস্যদের কোনো তথ্য মুছবে না।`,
  },
  en: {
    title: "Saved lists",
    none: "No lists saved yet. Set some filters, then keep them under a name.",
    name: "Name these filters",
    placeholder: "For example: Donors in Dhaka",
    save: "Save",
    saved: "List saved.",
    remove: (name: string) => `Delete the list “${name}”`,
    confirm: (name: string) => `Delete the list “${name}”? No member details are deleted.`,
  },
};

/** Filters kept under a name, shared by every admin; plus the form that keeps the ones in view. */
export function SavedSegments({
  segments,
  query,
  canSave,
}: {
  segments: SavedSegment[];
  query: string;
  /** False for a ready list or one already saved. */
  canSave: boolean;
}) {
  const t = copy[useAdminLocale()];
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const form = new FormData();
    form.set("name", name);
    form.set("query", query);
    startTransition(async () => {
      const result = await saveSegment(form);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(t.saved);
      setName("");
      router.refresh();
    });
  };

  const remove = (segment: SavedSegment) => {
    if (!window.confirm(t.confirm(segment.name))) return;
    startTransition(async () => {
      const result = await deleteSegment(segment.id);
      if (result.ok) router.refresh();
      else toast.error(result.error);
    });
  };

  return (
    <div className="space-y-3">
      <h3 className="font-sans text-sm font-semibold text-ink-900">{t.title}</h3>
      {segments.length === 0 && <p className="text-sm text-ink-600">{t.none}</p>}
      {segments.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {segments.map((s) => {
            const current = s.query === query;
            return (
              <li
                key={s.id}
                className={cn(
                  "inline-flex items-center rounded-full border transition-ui",
                  current ? "border-brand-800 bg-brand-800 text-white" : "border-ink-200 bg-surface text-ink-800 hover:border-brand-300"
                )}
              >
                <Link
                  href={`/admin/members/outreach?${s.query}`}
                  aria-current={current ? "page" : undefined}
                  className="inline-flex h-11 items-center gap-2 rounded-full ps-4 pe-1 text-sm font-medium"
                >
                  <Bookmark className="size-4 shrink-0" aria-hidden="true" />
                  {s.name}
                </Link>
                <button
                  type="button"
                  disabled={pending}
                  aria-label={t.remove(s.name)}
                  onClick={() => remove(s)}
                  className={cn("grid size-11 place-items-center rounded-full", current ? "text-white/80 hover:text-white" : "text-ink-500 hover:text-danger")}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {canSave && (
        <form onSubmit={save} className="flex max-w-md items-end gap-2">
          <label className="min-w-0 flex-1 text-sm font-medium text-ink-700">
            {t.name}
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={60}
              placeholder={t.placeholder}
              className="mt-1.5 h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600"
            />
          </label>
          <Button type="submit" variant="outline" disabled={pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t.save}
          </Button>
        </form>
      )}
    </div>
  );
}
