"use client";

import { useMemo, useState } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, X } from "lucide-react";

import type { FieldControlProps } from "@/components/ui/field";
import { districts, sortedDistricts } from "@/lib/types/members";
import { cn } from "@/lib/utils";

type District = (typeof districts)[number];

const copy = {
  bn: {
    placeholder: "জেলার নাম লিখুন বা বেছে নিন",
    empty: "এই নামে কোনো জেলা পাওয়া যায়নি",
    clear: "জেলা মুছে দিন",
    open: "জেলার তালিকা খুলুন",
  },
  en: {
    placeholder: "Type or choose a district",
    empty: "No district by that name",
    clear: "Clear the district",
    open: "Show the district list",
  },
};

// Bengali text can arrive composed or decomposed (য় vs য + ়), so both sides
// are put in one form before comparing.
const fold = (text: string) => text.normalize("NFC").toLowerCase().trim();

/**
 * Either name matches, whatever language the page is in: plenty of members
 * type "Dhaka" on the Bengali form, and the reverse.
 */
function matches(district: District, query: string) {
  const q = fold(query);
  return !q || fold(district.bn).includes(q) || fold(district.en).includes(q);
}

/**
 * The 64 districts as a searchable list: type to narrow it, arrows and Enter
 * to pick, or open it and scroll. Submits the district id as `district`, like
 * the plain select it replaces.
 */
export function DistrictPicker({
  locale,
  defaultValue,
  control,
  onChange,
}: {
  locale: "bn" | "en";
  defaultValue?: string | null;
  /** From <Field>: wires the label, helper and error to the input. */
  control: FieldControlProps;
  /** The chosen district's id; the hidden form value changes without an input event. */
  onChange?: (id: string | null) => void;
}) {
  const t = copy[locale];
  const items = useMemo(() => sortedDistricts(locale), [locale]);
  const other = locale === "bn" ? "en" : "bn";
  // Both controlled, so leaving the box can settle what was typed: a full
  // name ("khulna") is taken as that district, anything else falls back to
  // the district already chosen. Otherwise the box could show "Khulna" while
  // the form sends no district at all.
  const [value, setValue] = useState<District | null>(() => items.find((d) => d.id === defaultValue) ?? null);
  const [text, setText] = useState(() => value?.[locale] ?? "");
  const choose = (next: District | null) => {
    setValue(next);
    onChange?.(next?.id ?? null);
  };

  const settle = () => {
    const typed = fold(text);
    const exact = typed ? items.find((d) => fold(d.bn) === typed || fold(d.en) === typed) : undefined;
    if (exact) {
      choose(exact);
      setText(exact[locale]);
    } else if (!typed) {
      choose(null);
    } else {
      setText(value?.[locale] ?? "");
    }
  };

  return (
    <Combobox.Root
      items={items}
      name="district"
      value={value}
      onValueChange={(next: District | null) => {
        choose(next);
        setText(next?.[locale] ?? "");
      }}
      inputValue={text}
      onInputValueChange={(next: string) => setText(next)}
      // The first match is highlighted as soon as something is typed, so
      // Enter picks it.
      autoHighlight
      itemToStringLabel={(d: District) => d[locale]}
      itemToStringValue={(d: District) => d.id}
      isItemEqualToValue={(a: District, b: District) => a.id === b.id}
      filter={(d: District, query: string) => matches(d, query)}
    >
      <div
        className="relative"
        // Enter in this box picks a district; it must never submit the
        // whole form (this runs after the combobox's own handler).
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      >
        <Combobox.Input
          onBlur={settle}
          id={control.id}
          aria-describedby={control["aria-describedby"]}
          aria-invalid={control["aria-invalid"]}
          placeholder={t.placeholder}
          className={cn(
            "h-11 w-full min-w-0 rounded-lg border border-input bg-surface pr-22 pl-3 text-base text-foreground",
            "transition-ui outline-none placeholder:text-ink-400 hover:border-ink-400 focus:border-brand-600",
            "aria-invalid:border-danger",
            control.className
          )}
        />
        <div className="absolute inset-y-0 right-1 flex items-center">
          <Combobox.Clear
            aria-label={t.clear}
            className="flex size-9 items-center justify-center rounded-md text-ink-500 transition-ui hover:bg-surface-sunken hover:text-ink-800"
          >
            <X className="size-4" aria-hidden="true" />
          </Combobox.Clear>
          <Combobox.Trigger
            aria-label={t.open}
            className="flex size-9 items-center justify-center rounded-md text-ink-500 transition-ui hover:bg-surface-sunken hover:text-ink-800"
          >
            <ChevronDown className="size-4" aria-hidden="true" />
          </Combobox.Trigger>
        </div>
      </div>

      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4} className="isolate z-50 outline-none">
          <Combobox.Popup className="max-h-[min(var(--available-height),20rem)] w-(--anchor-width) overflow-y-auto overscroll-contain rounded-lg bg-surface p-1 text-foreground shadow-md ring-1 ring-foreground/10">
            <Combobox.Empty className="px-3 py-2.5 text-sm text-ink-500 empty:p-0">{t.empty}</Combobox.Empty>
            <Combobox.List>
              {(district: District) => (
                <Combobox.Item
                  key={district.id}
                  value={district}
                  className="flex min-h-11 cursor-default items-center justify-between gap-3 rounded-md px-3 text-base text-ink-800 select-none data-highlighted:bg-brand-50 data-highlighted:text-brand-900 data-selected:font-semibold"
                >
                  <span className="min-w-0 truncate">
                    {district[locale]}
                    <span className="ml-2 text-sm font-normal text-ink-400">{district[other]}</span>
                  </span>
                  <Combobox.ItemIndicator>
                    <Check className="size-4 text-brand-700" aria-hidden="true" />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
