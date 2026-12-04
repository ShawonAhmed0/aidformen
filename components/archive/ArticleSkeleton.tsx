import { Container } from "@/components/ui/container";

/**
 * Stand-in for a post page while it loads: the same column, cover shape and
 * rail as the real page, so the content replaces it in place.
 */
export function ArticleSkeleton() {
    return (
        <main aria-busy="true" className="py-10 sm:py-14">
            <p role="status" className="sr-only">
                লোড হচ্ছে… Loading…
            </p>
            <Container>
                <div
                    aria-hidden="true"
                    className="mx-auto grid max-w-5xl gap-12 motion-safe:animate-pulse lg:grid-cols-[minmax(0,44rem)_17rem] lg:justify-between lg:gap-10"
                >
                    <div>
                        <div className="h-4 w-40 rounded-full bg-ink-100" />
                        <div className="mt-6 flex gap-2">
                            <div className="h-7 w-24 rounded-full bg-brand-100" />
                            <div className="h-7 w-20 rounded-full bg-ink-100" />
                        </div>
                        <div className="mt-5 space-y-3">
                            <div className="h-8 w-full rounded-lg bg-ink-100" />
                            <div className="h-8 w-3/4 rounded-lg bg-ink-100" />
                        </div>
                        <div className="mt-6 h-14 rounded-2xl bg-ink-100" />
                        <div className="mt-8 aspect-16/9 rounded-2xl bg-ink-100" />
                        <div className="mt-8 space-y-3">
                            {["w-full", "w-full", "w-11/12", "w-full", "w-4/5", "w-2/3"].map((w, i) => (
                                <div key={i} className={`h-4 rounded-full bg-ink-100 ${w}`} />
                            ))}
                        </div>
                    </div>
                    <div className="hidden space-y-4 lg:block">
                        <div className="h-5 w-32 rounded-full bg-ink-100" />
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="flex gap-3">
                                <div className="aspect-4/3 w-24 shrink-0 rounded-lg bg-ink-100" />
                                <div className="flex-1 space-y-2 pt-1">
                                    <div className="h-3 rounded-full bg-ink-100" />
                                    <div className="h-3 w-2/3 rounded-full bg-ink-100" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Container>
        </main>
    );
}
