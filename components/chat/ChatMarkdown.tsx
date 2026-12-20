import { Fragment } from "react";
import { ArrowUpRight } from "lucide-react";

import { localizedArticlePath, siteArticlePath } from "@/lib/chat/article-links";
import type { Locale } from "@/lib/i18n/config";

/**
 * A deliberately tiny Markdown renderer for chat bubbles.
 *
 * The system prompt asks for conversational prose, but a model will still reach
 * for `**bold**`, a `#` heading or a `-` list now and then, and rendering the
 * reply as plain text showed visitors the raw asterisks. This covers only what
 * the assistant actually emits — headings, bullets, numbered lists, bold,
 * italic and inline code — which is far less than a Markdown dependency and
 * enough to stop the syntax leaking through.
 *
 * Everything is built as React nodes, never `dangerouslySetInnerHTML`, so a
 * reply that contains HTML is shown as text rather than mounted.
 *
 * `[title](path)` becomes a link only when the path is on `links`
 * (locale-less): the admin's article links, the site's posts and the few
 * pages the prompt offers. Anything else — an invented path,
 * another host, `javascript:` — keeps its title as plain text.
 */

export type ChatLinkContext = {
    links: ReadonlySet<string>;
    locale: Locale;
    newTabLabel: string;
};

// Links are masked before the inline spans run, so an `_` in a slug can't
// open an italic, and `**[title](path)**` bolds the link instead of leaking
// its asterisks around it.
const LINK = /\[([^\]\n]+)\]\(([^()\s]+)\)/g;
// A link still streaming in, or cut off by the token limit: its title alone,
// not a long half-typed path.
const PARTIAL_LINK = /\[([^\]\n]+)\]\([^()\s]*$/;
const MASK = /\u0000(\d+)\u0000/;

type FoundLink = { label: string; href: string };
type Leaf = (chunk: string, key: string) => React.ReactNode[];

function linkNode(link: FoundLink | undefined, key: string, context: ChatLinkContext | null) {
    if (!link) return null;
    const path = context ? siteArticlePath(link.href) : null;
    if (!context || !path || !context.links.has(path)) return link.label;

    return (
        <a
            key={key}
            href={localizedArticlePath(path, context.locale)}
            // A new tab: the conversation lives only in this page's memory,
            // and following a link here would end it.
            target="_blank"
            rel="noopener"
            className="font-medium text-brand-800 underline decoration-brand-300 underline-offset-2 transition-ui hover:decoration-brand-800"
        >
            {link.label}
            <ArrowUpRight className="ms-0.5 inline size-3.5 align-[-0.125em]" aria-hidden="true" />
            <span className="sr-only"> ({context.newTabLabel})</span>
        </a>
    );
}

function withLinks(text: string, keyPrefix: string, context: ChatLinkContext | null) {
    const found: FoundLink[] = [];
    const masked = text
        .replace(/\u0000/g, "")
        .replace(PARTIAL_LINK, "$1")
        .replace(LINK, (_, label: string, href: string) => `\u0000${found.push({ label, href }) - 1}\u0000`);

    const leaf: Leaf = (chunk, key) =>
        chunk
            .split(MASK)
            .map((part, i) => (i % 2 ? linkNode(found[Number(part)], `${key}-${i}`, context) : part));

    return inline(masked, keyPrefix, leaf);
}

// Inline spans are matched in one pass so the earliest opener wins and `**a**`
// is never mistaken for two italics.
const INLINE = /(\*\*|__)(.+?)\1|(\*|_)(.+?)\3|`([^`]+)`/g;

function inline(text: string, keyPrefix: string, leaf: Leaf) {
    const nodes: React.ReactNode[] = [];
    let last = 0;

    for (const m of text.matchAll(INLINE)) {
        const at = m.index;
        if (at > last) nodes.push(...leaf(text.slice(last, at), `${keyPrefix}-s${last}`));

        const key = `${keyPrefix}-${at}`;
        if (m[2] !== undefined) {
            nodes.push(<strong key={key}>{leaf(m[2], key)}</strong>);
        } else if (m[4] !== undefined) {
            nodes.push(<em key={key}>{leaf(m[4], key)}</em>);
        } else {
            nodes.push(
                <code key={key} className="rounded bg-ink-200 px-1 py-0.5 text-2xs">
                    {leaf(m[5], key)}
                </code>
            );
        }

        last = at + m[0].length;
    }

    if (last < text.length) nodes.push(...leaf(text.slice(last), `${keyPrefix}-s${last}`));
    return nodes;
}

type Block =
    | { kind: "p"; lines: string[] }
    | { kind: "h"; text: string }
    | { kind: "ul" | "ol"; items: string[] };

function parse(source: string): Block[] {
    const blocks: Block[] = [];

    for (const raw of source.split("\n")) {
        const line = raw.trim();
        const previous = blocks[blocks.length - 1];

        // A blank line ends whatever was open; the next line starts fresh.
        if (!line) {
            if (previous?.kind === "p") blocks.push({ kind: "p", lines: [] });
            continue;
        }

        const heading = /^#{1,6}\s+(.*)$/.exec(line);
        if (heading) {
            blocks.push({ kind: "h", text: heading[1] });
            continue;
        }

        const bullet = /^[-*+]\s+(.*)$/.exec(line);
        if (bullet) {
            if (previous?.kind === "ul") previous.items.push(bullet[1]);
            else blocks.push({ kind: "ul", items: [bullet[1]] });
            continue;
        }

        const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
        if (numbered) {
            if (previous?.kind === "ol") previous.items.push(numbered[1]);
            else blocks.push({ kind: "ol", items: [numbered[1]] });
            continue;
        }

        // Wrapped prose keeps its single newlines, which the bubble renders as
        // line breaks — the model uses them to separate thoughts.
        if (previous?.kind === "p") previous.lines.push(line);
        else blocks.push({ kind: "p", lines: [line] });
    }

    return blocks.filter((b) => b.kind !== "p" || b.lines.length > 0);
}

export function ChatMarkdown({
    content,
    links,
}: {
    content: string;
    /** Without it no reply text becomes a link. */
    links?: ChatLinkContext;
}) {
    const blocks = parse(content);
    const context = links ?? null;

    return (
        <>
            {blocks.map((block, i) => {
                if (block.kind === "h") {
                    // Rendered as emphasis rather than a real heading: these are
                    // mid-conversation labels, not document structure, and they
                    // would otherwise land in the page's heading outline.
                    return (
                        <p key={i} className="mt-3 font-semibold text-ink-800 first:mt-0">
                            {withLinks(block.text, `h${i}`, context)}
                        </p>
                    );
                }

                if (block.kind === "p") {
                    return (
                        <p key={i} className="mt-2 first:mt-0">
                            {block.lines.map((line, j) => (
                                <Fragment key={j}>
                                    {j > 0 && <br />}
                                    {withLinks(line, `p${i}-${j}`, context)}
                                </Fragment>
                            ))}
                        </p>
                    );
                }

                const List = block.kind === "ul" ? "ul" : "ol";
                return (
                    <List
                        key={i}
                        className={
                            block.kind === "ul"
                                ? "mt-2 list-disc space-y-1 ps-5 first:mt-0"
                                : "mt-2 list-decimal space-y-1 ps-5 first:mt-0"
                        }
                    >
                        {block.items.map((item, j) => (
                            <li key={j}>{withLinks(item, `l${i}-${j}`, context)}</li>
                        ))}
                    </List>
                );
            })}
        </>
    );
}
