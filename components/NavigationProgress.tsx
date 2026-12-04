"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import { cn } from "@/lib/utils";

/** Fired by instrumentation-client.ts the moment a client navigation starts. */
export const NAVIGATION_START_EVENT = "app:navigation-start";

type Phase = "idle" | "loading" | "done";

/**
 * A thin bar along the top of the window while a page is on its way.
 *
 * A click on a link used to give no sign of life until the next page had
 * rendered — on a slow connection that read as a dead link. The bar starts the
 * moment Next.js begins a navigation and finishes when the URL has changed.
 */
export function NavigationProgress() {
    const [phase, setPhaseState] = useState<Phase>("idle");
    const [width, setWidth] = useState(0);
    const timers = useRef<number[]>([]);
    // Read by event handlers, which would otherwise see a stale phase.
    const phaseRef = useRef<Phase>("idle");
    // The page on screen. Not window.location: by the time the start event
    // fires, the address bar can already show the destination.
    const shown = useRef<string | null>(null);
    const setPhase = (next: Phase) => {
        phaseRef.current = next;
        setPhaseState(next);
    };

    const clearTimers = () => {
        timers.current.forEach((id) => window.clearTimeout(id));
        timers.current = [];
    };

    useEffect(() => {
        const start = (event: Event) => {
            const url = (event as CustomEvent<string>).detail;
            try {
                const target = new URL(url, window.location.href);
                // Same page (or only a #fragment): nothing will load.
                if (`${target.pathname}${target.search}` === shown.current) return;
            } catch {
                return;
            }
            clearTimers();
            setPhase("loading");
            setWidth(8);
            // Creeps towards 90% and waits there; the real finish comes from the route change.
            [[120, 35], [600, 60], [1500, 78], [3500, 90]].forEach(([delay, value]) =>
                timers.current.push(window.setTimeout(() => setWidth(value), delay))
            );
            // Never leave a bar hanging if a navigation is abandoned.
            timers.current.push(window.setTimeout(() => setPhase("idle"), 15000));
            timers.current.push(window.setTimeout(() => setWidth(0), 15400));
        };
        window.addEventListener(NAVIGATION_START_EVENT, start);
        return () => {
            window.removeEventListener(NAVIGATION_START_EVENT, start);
            clearTimers();
        };
    }, []);

    const arrived = (page: string) => {
        shown.current = page;
        if (phaseRef.current !== "loading") return;
        clearTimers();
        setWidth(100);
        setPhase("done");
        // Fade out at full width, then reset once it can't be seen.
        timers.current.push(window.setTimeout(() => setPhase("idle"), 350));
        timers.current.push(window.setTimeout(() => setWidth(0), 700));
    };

    return (
        <>
            {/* useSearchParams needs its own Suspense boundary, or it would
                make every page that renders this bar client-only. */}
            <Suspense fallback={null}>
                <RouteWatcher onChange={arrived} />
            </Suspense>
            <div
                aria-hidden="true"
                className={cn(
                    "pointer-events-none fixed inset-x-0 top-0 z-100 h-[3px] transition-opacity duration-300",
                    phase === "idle" ? "opacity-0" : "opacity-100"
                )}
            >
                <div
                    className="h-full rounded-r-full bg-brand-600 shadow-[0_0_8px] shadow-brand-500/60 transition-[width] duration-300 ease-out motion-reduce:transition-none"
                    style={{ width: `${width}%` }}
                />
            </div>
        </>
    );
}

function RouteWatcher({ onChange }: { onChange: (page: string) => void }) {
    const pathname = usePathname();
    const search = useSearchParams().toString();

    useEffect(() => {
        onChange(`${pathname}${search ? `?${search}` : ""}`);
        // onChange is stable in behaviour; only a new URL should trigger it.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname, search]);

    return null;
}
