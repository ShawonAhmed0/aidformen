import { pick, type Locale } from "@/lib/i18n/config";
import { archiveShortPath, type ArchiveContentType, type ArchiveEntry } from "@/lib/types/archive";

/**
 * What the assistant knows of the site's own posts: one block for the
 * prompt and the matching set of paths the chat may turn into links. Both
 * come from here, so a post the model is shown is always a post the
 * renderer will link.
 *
 * Every published post goes in, newest first, each cut to a short excerpt:
 * the whole text of every post would be about ten times the rest of the
 * prompt on every message. The order and the cuts are fixed, so the block
 * stays byte-identical between requests and the prompt cache can hold it.
 */

/** Newest posts kept; past this the oldest drop out of the bot's view. */
const POST_LIMIT = 40;
/**
 * Plain-text characters of each post's body. The excerpt is read from the
 * English translation whenever there is one, whatever the visitor's
 * language: Bengali costs about four times the tokens for the same words,
 * and the model replies in Bengali from an English excerpt just as well.
 */
const EXCERPT_CHARS = { en: 600, bn: 300 };

const typeLabels: Record<ArchiveContentType, { bn: string; en: string }> = {
  event: { bn: "অনুষ্ঠান", en: "Event" },
  press_release: { bn: "প্রেস বিজ্ঞপ্তি", en: "Press release" },
  media_coverage: { bn: "সংবাদমাধ্যমে", en: "Media coverage" },
  mens_rights_news: { bn: "পুরুষ অধিকার সংবাদ", en: "Men's rights news" },
  case_study: { bn: "কেস স্টাডি", en: "Case study" },
  report: { bn: "প্রতিবেদন", en: "Report" },
};

const entities: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** Stored post bodies are editor HTML; the model needs only the words. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(br|\/p|\/li|\/h[1-6]|\/div|\/blockquote)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
      if (code[0] === "#") {
        const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : " ";
      }
      return entities[code.toLowerCase()] ?? match;
    })
    .replace(/[ \t ]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Cut at a word boundary, so a Bengali word is never split mid-cluster. */
function excerpt(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.search(/\s\S*$/);
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trim()} …`;
}

const newestFirst = (a: ArchiveEntry, b: ArchiveEntry) =>
  (b.event_date ?? b.created_at).localeCompare(a.event_date ?? a.created_at) || a.id.localeCompare(b.id);

/** The locale-less path a post is linked by in chat, as `siteArticlePath` reads it back. */
export const postChatPath = (entry: Pick<ArchiveEntry, "id">) => archiveShortPath("bn", entry.id).slice(3);

/** Paths for the renderer's allow-list; the same for both languages. */
export function sitePostPaths(entries: ArchiveEntry[]): string[] {
  return [...entries].sort(newestFirst).slice(0, POST_LIMIT).map(postChatPath);
}

export function sitePostsBlock(entries: ArchiveEntry[], locale: Locale): string {
  const date = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });

  return [...entries]
    .sort(newestFirst)
    .slice(0, POST_LIMIT)
    .map((entry) => {
      const title = pick(locale, entry.heading, entry.heading_en).replace(/\[/g, "(").replace(/\]/g, ")").trim();
      const meta = [
        typeLabels[entry.content_type]?.[locale],
        pick(locale, entry.category, entry.category_en),
        date.format(new Date(entry.event_date ?? entry.created_at)),
      ]
        .filter(Boolean)
        .join(" · ");
      const english = htmlToText(entry.body_en ?? "");
      const body = english
        ? excerpt(english, EXCERPT_CHARS.en)
        : excerpt(htmlToText(entry.body ?? ""), EXCERPT_CHARS.bn);
      return `[${title}](${archiveShortPath(locale, entry.id)})\n${meta}${body ? `\n${body}` : ""}`;
    })
    .join("\n\n");
}

/** Below this a post shares only a word or two in passing. */
const MIN_SCORE = 4;

/** Words too common to tell posts apart, in either language. */
const STOPWORDS = new Set(
  (
    "আমি আমার আমাকে আমরা আমাদের তুমি আপনি আপনার তার তাকে তারা সে এবং ও কী কি কেন কিভাবে কীভাবে করে করেছে করেছেন করব করবো করতে " +
    "এখন এই সেই একটি একজন হয় হয়েছে হচ্ছে না নেই জন্য থেকে সাথে সঙ্গে যে কে এর আর বা নামে উপর দিয়ে দিয়েছে চাই পারি পারব কোন কোনো " +
    "the a an i my me we our you your she he her his they them to of and in on for is was are be what do does should can could with that this it " +
    "about how why from have has had will would not no says said saying tell told been just also very file files filed"
  ).split(" ")
);

/**
 * "promised" and "promise", "কাবিনের" and "কাবিন" are one word to a reader:
 * strip the commonest endings so either form finds the other.
 */
const stem = (word: string) =>
  /^[a-z]+$/.test(word)
    ? word.replace(/(ing|ed|es|s)$/, "")
    : word.replace(/(গুলো|গুলি|দের|য়ের|য়ের|ের|কে|তে|টি|টা|য়|য়|র)$/u, "");

const terms = (text: string) =>
  new Set(
    text
      .toLowerCase()
      .split(/[^\p{L}\p{M}\p{N}]+/u)
      .filter((word) => word.length >= 3 && !STOPWORDS.has(word))
      .map(stem)
      .filter((word) => word.length >= 3)
  );

/**
 * The posts that share the most telling words with the conversation: a
 * topic or title match counts most, and a word found in nearly every post
 * counts for little. Plain substring matching, so Bengali case endings
 * ("যৌতুকের", "মামলায়") still find their root. Naming them per turn is what
 * gets them linked: with only the full list in the prompt the model often
 * answered a dowry question without the two dowry case studies.
 */
export function scorePosts(entries: ArchiveEntry[], conversation: string) {
  const posts = [...entries].sort(newestFirst).slice(0, POST_LIMIT);

  const docs = posts.map((entry) => ({
    entry,
    head: `${entry.heading} ${entry.heading_en ?? ""} ${entry.category ?? ""} ${entry.category_en ?? ""}`.toLowerCase(),
    body: `${htmlToText(entry.body ?? "")} ${htmlToText(entry.body_en ?? "")}`.toLowerCase(),
  }));
  const query = [...terms(conversation)];
  const weight = new Map(
    query.map((term) => {
      const found = docs.filter((doc) => doc.head.includes(term) || doc.body.includes(term)).length;
      return [term, found ? Math.log(1 + docs.length / found) : 0];
    })
  );

  return docs
    .map((doc) => ({
      entry: doc.entry,
      titleHits: query.filter((term) => doc.head.includes(term)),
      score: query.reduce(
        (sum, term) => sum + (weight.get(term) ?? 0) * ((doc.head.includes(term) ? 3 : 0) + (doc.body.includes(term) ? 1 : 0)),
        0
      ),
    }))
    .sort((a, b) => b.score - a.score);
}

export function relatedPosts(entries: ArchiveEntry[], conversation: string, locale: Locale, limit = 3): string {
  return scorePosts(entries, conversation)
    // On topic means a word of the conversation in the title or topic, and
    // more than one common word in common.
    .filter((doc) => doc.score >= MIN_SCORE && doc.titleHits.length > 0)
    .slice(0, limit)
    .map(({ entry }) => {
      const title = pick(locale, entry.heading, entry.heading_en).replace(/\[/g, "(").replace(/\]/g, ")").trim();
      return `- [${title}](${archiveShortPath(locale, entry.id)})`;
    })
    .join("\n");
}
