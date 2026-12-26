"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Clock, Loader2, MessageSquarePlus } from "lucide-react";
import { toast } from "sonner";

import { submitArchiveComment, withdrawArchiveComment } from "@/lib/actions/comments";
import { commentsCopy } from "@/lib/i18n/comments";
import { createMemberClient } from "@/lib/supabase/client";
import { memberStanding, type MemberRow } from "@/lib/types/members";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

type Own = { id: string; body: string; status: "pending" | "rejected"; created_at: string };
type State =
  | { kind: "loading" }
  | { kind: "signedOut" }
  | { kind: "notEligible" }
  | { kind: "ready"; own: Own[] };

/**
 * The comment box under a post. The post page itself is cached and shared, so
 * who is signed in is worked out here in the browser, never on the server.
 */
export function CommentComposer({ entryId, locale }: { entryId: string; locale: "bn" | "en" }) {
  const t = commentsCopy[locale];
  const pathname = usePathname();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    const supabase = createMemberClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      setState({ kind: "signedOut" });
      return;
    }
    const [{ data: member }, { data: own }] = await Promise.all([
      supabase.from("members").select("plan, expires_at").eq("id", session.user.id).maybeSingle(),
      supabase
        .from("archive_comments")
        .select("id, body, status, created_at")
        .eq("entry_id", entryId)
        .eq("member_id", session.user.id)
        .neq("status", "approved")
        .order("created_at"),
    ]);
    const standing = member ? memberStanding(member as Pick<MemberRow, "plan" | "expires_at">) : "free";
    if (standing !== "active" && standing !== "lifetime") {
      setState({ kind: "notEligible" });
      return;
    }
    setState({ kind: "ready", own: (own as Own[] | null) ?? [] });
  }, [entryId]);

  useEffect(() => {
    // Loading the signed-in state is the point of this effect: the post page
    // is shared and cached, so it can't know who is reading.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = body.trim();
    if (text.length < 2 || text.length > 2000) {
      toast.error(t.errLength);
      return;
    }
    const form = new FormData();
    form.set("locale", locale);
    form.set("entry_id", entryId);
    form.set("body", text);
    setPending(true);
    const result = await submitArchiveComment(form);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setBody("");
    toast.success(t.sent);
    void load();
  };

  const withdraw = async (id: string) => {
    await withdrawArchiveComment(id);
    void load();
  };

  if (state.kind === "loading") {
    return (
      <p role="status" className="flex min-h-11 items-center gap-2 text-sm text-ink-500">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        {t.checking}
      </p>
    );
  }

  if (state.kind === "signedOut" || state.kind === "notEligible") {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-ink-200 bg-surface-sunken p-4">
        <MessageSquarePlus className="size-5 shrink-0 text-brand-700" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-sm text-ink-700">
          {state.kind === "signedOut" ? t.signedOut : t.notEligible}
        </p>
        <div className="flex flex-wrap gap-2">
          {state.kind === "signedOut" && (
            <Link
              href={`/${locale}/login?next=${encodeURIComponent(pathname)}`}
              className={buttonVariants({ variant: "outline" })}
            >
              {t.login}
            </Link>
          )}
          <Link href={`/${locale}/${state.kind === "signedOut" ? "join" : "membership"}`} className={buttonVariants({ variant: "ghost" })}>
            {state.kind === "signedOut" ? t.becomeMember : t.renewOrJoin}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {state.own.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ink-800">{t.yours}</h3>
          <ul className="space-y-2">
            {state.own.map((comment) => (
              <li key={comment.id} className="rounded-xl border border-warning-line bg-warning-soft/60 p-4">
                <p className="whitespace-pre-line text-sm text-ink-800">{comment.body}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                    <Clock className="size-3.5" aria-hidden="true" />
                    {comment.status === "pending" ? t.awaiting : t.returned}
                  </span>
                  {comment.status === "pending" && (
                    <Button type="button" variant="ghost" onClick={() => void withdraw(comment.id)}>
                      {t.withdraw}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={submit} className="space-y-3">
        <Field label={t.label} helper={t.help}>
          {(props) => (
            <Textarea
              {...props}
              name="body"
              rows={4}
              maxLength={2000}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder={t.placeholder}
            />
          )}
        </Field>
        <Button type="submit" disabled={pending || body.trim().length < 2}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {pending ? t.submitting : t.submit}
        </Button>
      </form>
    </div>
  );
}
