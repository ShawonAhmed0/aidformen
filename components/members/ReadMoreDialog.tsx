"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BookOpenText, X } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * "Read more" on a plan's page, and the sheet of paragraphs it opens. The text
 * arrives as server-rendered children and stays in the closed <dialog>, so
 * search engines still read it and none of it ships as script.
 */
export function ReadMoreDialog({
  label,
  closeLabel,
  title,
  note,
  footer,
  children,
}: {
  label: string;
  closeLabel: string;
  title: string;
  /** Under the title: the price. */
  note: string;
  /** Stays in view under the text: the way on to the form. */
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);

  // showModal() brings the focus trap, Escape and an inert page behind it.
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="w-full sm:w-auto"
      >
        <BookOpenText aria-hidden="true" />
        {label}
      </Button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        // A click on the backdrop lands on the <dialog> itself.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-hidden rounded-3xl bg-surface p-0 text-start text-foreground shadow-2xl backdrop:bg-brand-950/70 backdrop:backdrop-blur-sm open:flex open:flex-col motion-safe:open:animate-in motion-safe:open:duration-300 motion-safe:open:fade-in-0 motion-safe:open:slide-in-from-bottom-6"
      >
        <header className="flex items-start gap-4 border-b border-ink-200 px-5 py-4 sm:px-8 sm:py-5">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-2xl leading-snug text-brand-900 sm:text-3xl">
              {title}
            </h2>
            <p className="mt-0.5 text-sm text-ink-600">{note}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={closeLabel}
            onClick={() => dialog.current?.close()}
            className="-me-2"
          >
            <X aria-hidden="true" />
          </Button>
        </header>

        {/* Focusable, so the arrow keys scroll it: there is nothing to tab to in the text. */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={titleId}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 -outline-offset-2 sm:px-8 sm:py-8"
        >
          {children}
        </div>

        <footer className="border-t border-ink-200 bg-surface-sunken px-5 py-4 sm:px-8">{footer}</footer>
      </dialog>
    </>
  );
}
