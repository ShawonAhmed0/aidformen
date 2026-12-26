"use client";

import Link from "next/link";
import Image from "next/image";
import { Mail, Lock, ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { createClient, createMemberClient, createSignInClient } from "@/lib/supabase/client";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionary";
import { Container } from "@/components/ui/container";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { isStaffRole } from "@/lib/auth/staff";

export function LoginForm({ locale, t }: { locale: Locale; t: Dictionary }) {
    const router = useRouter();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    // Signed in, now loading the dashboard: the slow part once the password
    // has been accepted, so it gets its own message instead of a frozen button.
    const [opening, setOpening] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);
        setLoading(true);

        const fail = (message: string) => {
            // Replaces alert(): the message now sits in the form, is announced
            // to screen readers, and does not block the page.
            setLoading(false);
            setOpening(false);
            setFormError(message);
            toast.error(t.auth.loginFailed);
        };

        // Checked without being stored: a browser keeps a staff login and a
        // member login side by side, and only the role says which this is.
        const signIn = createSignInClient();
        const { data, error } = await signIn.auth.signInWithPassword({ email, password });
        if (error) return fail(error.message);

        const user = data.user;
        setOpening(true);

        // Side by side, not one after the other: each is a round trip, and
        // together they were most of the wait after the password was accepted.
        const [, { data: profile }, { data: member }] = await Promise.all([
            // A completed/abandoned recovery marker must never carry into a new
            // ordinary login session, even if the earlier cleanup request failed.
            fetch(`/${locale}/auth/recovery-complete`, {
                method: "POST",
                cache: "no-store",
                credentials: "same-origin",
            }).catch(() => undefined),
            signIn.from("profiles").select("role").eq("id", user.id).single(),
            signIn.from("members").select("id").eq("id", user.id).maybeSingle(),
        ]);

        const staff = isStaffRole(profile?.role);
        const { error: keepError } = await (staff ? createClient() : createMemberClient()).auth.setSession(data.session);
        if (keepError) return fail(keepError.message);

        // Staff who are members too get their member login as well, unless
        // someone else's is open here. A second sign-in, because the two
        // logins can't share one refresh token.
        let asMember = !staff;
        if (staff && member) {
            const memberClient = createMemberClient();
            const { data: open } = await memberClient.auth.getSession();
            asMember = open.session
                ? open.session.user.id === user.id
                : !(await memberClient.auth.signInWithPassword({ email, password })).error;
        }

        // Back to the post a member left to log in and comment. Only a path
        // on this site's public pages, so the parameter can't redirect away.
        // Comments need the member login, so other staff go to the admin.
        const next = new URLSearchParams(window.location.search).get("next");
        if (asMember && next && /^\/(bn|en)\/(news|research)\/[^/\\?#]+$/.test(next)) {
            router.push(next);
            return;
        }

        // Staff to the admin, members to their own account page.
        if (staff) {
            router.push("/admin");
        } else {
            router.push(`/${locale}/account`);
        }
    };

    return (
        <main className="bg-surface-sunken">
            <Container className="flex min-h-[calc(100dvh-4.5rem)] items-center justify-center py-14">
                <Card
                    padded="lg"
                    elevation="md"
                    className="w-full max-w-md"
                >
                    <div className="flex flex-col items-center text-center">
                        <Image
                            src="/logo (1).png"
                            alt=""
                            width={60}
                            height={60}
                            priority
                            className="size-15 object-contain"
                        />

                        <h1 className="mt-4 text-3xl text-brand-800">{t.auth.loginTitle}</h1>

                        <p className="mt-2 text-sm text-ink-500">
                            {t.auth.loginSubtitle}
                        </p>
                    </div>

                    <form onSubmit={handleLogin} noValidate className="mt-8 space-y-5">
                        {/* Form-level error, announced once rather than per field. */}
                        {formError && (
                            <div
                                role="alert"
                                className="rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"
                            >
                                {formError}
                            </div>
                        )}

                        <Field label={t.auth.email} icon={Mail} required>
                            {(props) => (
                                <Input
                                    {...props}
                                    name="email"
                                    type="email"
                                    inputMode="email"
                                    autoComplete="email"
                                    placeholder="example@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            )}
                        </Field>

                        <Field
                            label={t.auth.password}
                            icon={Lock}
                            required
                            action={
                                <Link
                                    href={`/${locale}/forgot-password`}
                                    // 44px tall to the finger, but the negative margin keeps it
                                    // from pushing the label row apart.
                                    className="-my-3 inline-flex min-h-11 items-center rounded-sm text-xs font-medium text-brand-700 transition-ui hover:text-brand-800 hover:underline"
                                >
                                    {t.auth.forgot}
                                </Link>
                            }
                        >
                            {(props) => (
                                <div className="relative">
                                    <Input
                                        {...props}
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="current-password"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className={`${props.className} pr-12`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-ink-500 transition-ui hover:bg-ink-100 hover:text-ink-800"
                                        aria-label={
                                            showPassword
                                                ? t.auth.hidePassword
                                                : t.auth.showPassword
                                        }
                                    >
                                        {showPassword ? (
                                            <EyeOff className="size-[18px]" />
                                        ) : (
                                            <Eye className="size-[18px]" />
                                        )}
                                    </button>
                                </div>
                            )}
                        </Field>

                        <label className="flex items-center gap-2.5 text-sm text-ink-600">
                            <input
                                type="checkbox"
                                name="remember"
                                className="size-4 rounded border-ink-300 accent-brand-800"
                            />
                            {t.auth.remember}
                        </label>

                        <Button
                            type="submit"
                            size="lg"
                            className="w-full"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="animate-spin" aria-hidden="true" />
                                    {opening ? t.auth.openingDashboard : t.auth.loggingIn}
                                </>
                            ) : (
                                <>
                                    {t.auth.loginCta}
                                    <ArrowLeft aria-hidden="true" className="rotate-180" />
                                </>
                            )}
                        </Button>
                    </form>

                    <p className="mt-6 text-center text-sm text-ink-600">
                        {locale === "bn" ? "এখনো সদস্য নন?" : "Not a member yet?"}{" "}
                        <Link
                            href={`/${locale}/join`}
                            className="font-semibold text-brand-700 hover:underline"
                        >
                            {locale === "bn" ? "সদস্য হোন" : "Become a member"}
                        </Link>
                    </p>
                </Card>
            </Container>
        </main>
    );
}
