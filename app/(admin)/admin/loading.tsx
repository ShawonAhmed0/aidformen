/**
 * Shown inside the admin shell — sidebar and header stay put — while an admin
 * page loads. The Problem feed and Reports read a lot; a blank pane read as a
 * stuck click.
 */
export default function AdminLoading() {
    return (
        <div className="mx-auto max-w-6xl space-y-6" aria-busy="true">
            <p role="status" className="sr-only">
                লোড হচ্ছে… Loading…
            </p>
            <div className="space-y-3 motion-safe:animate-pulse" aria-hidden="true">
                <div className="h-8 w-56 rounded-lg bg-ink-200/70" />
                <div className="h-4 w-full max-w-xl rounded-full bg-ink-200/60" />
            </div>
            <div className="grid grid-cols-2 gap-4 motion-safe:animate-pulse xl:grid-cols-4" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-28 rounded-xl border border-ink-200 bg-surface p-5">
                        <div className="h-3 w-20 rounded-full bg-ink-200/70" />
                        <div className="mt-4 h-7 w-14 rounded-lg bg-ink-200/70" />
                    </div>
                ))}
            </div>
            <div className="space-y-4 rounded-xl border border-ink-200 bg-surface p-6 motion-safe:animate-pulse" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-center gap-4">
                        <div className="size-10 shrink-0 rounded-full bg-ink-200/70" />
                        <div className="flex-1 space-y-2">
                            <div className="h-4 w-1/3 rounded-full bg-ink-200/70" />
                            <div className="h-3 w-2/3 rounded-full bg-ink-200/50" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
