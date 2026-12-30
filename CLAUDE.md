@AGENTS.md

# Aid For Men Foundation — website

Bilingual (Bengali / English) site for a Bangladeshi non-profit: public pages, a
Media Center and Research & Case Studies section, an admin CMS, and a grounded
chatbot, plus a membership system: anyone can register as a member (email +
password) and pay dues by Bangla QR. Bengali is the source language; English is a translation layer that falls back to Bengali.

## Stack

| | |
|---|---|
| Framework | Next.js **16.2.9**, App Router, React 19.2.4, TypeScript |
| Styling | Tailwind **v4** (CSS-first config in `app/globals.css`), shadcn + Base UI primitives |
| Motion | `motion` (Framer) — `motion/react` |
| Data / auth / storage | Supabase (`@supabase/ssr`) |
| Chatbot | `@anthropic-ai/sdk`, model `claude-haiku-4-5` |

**Read `node_modules/next/dist/docs/` before writing Next-specific code.** This
version differs from training data in ways that matter — most visibly, the
middleware file is **`proxy.ts` at the repo root**, not `middleware.ts`, and it
exports `proxy()`.

## Commands

```bash
npm run dev
```

- `npx tsc --noEmit` and `npx eslint .` are the fast checks — run both.
- `npm run build` is slow and has missed runtime-only faults; never rely on it alone.
- **Do not commit, push or build unless asked.** Finish the work and report.

## Layout

```
app/
  (public)/[lang]/…     locale-prefixed public site: /bn/…, /en/…
  (admin)/admin/…       CMS, no locale prefix, admin-only (…/archive, …/team, …)
  api/chat/route.ts     chatbot endpoint (streams text/plain)
  globals.css           the entire design system
  fonts.ts              next/font — Inter (Latin) + Kalpurush/Noto Serif Bengali
components/
  ui/                   shared primitives — Button, Container, Card, Badge, Field…
  admin/  archive/  chat/  members/ feature components
  forms/                Login, Register, Contact
lib/
  actions/              "use server" mutations
  content/              read queries
  i18n/                 config.ts (pick, pickBrand, locales) + dictionary.ts
  supabase/             client.ts (browser) / server.ts (RSC + actions)
  types/                shared row and enum types
supabase/migrations/    numbered .sql, applied by hand in the dashboard
proxy.ts                locale detection/redirect + admin auth gate
```

## Routing and i18n

- `proxy.ts` redirects un-prefixed public paths to a detected locale (cookie →
  `Accept-Language` → `bn`) and stores the choice in `NEXT_LOCALE`. `/admin` and
  `/dashboard` are exempt and carry no prefix.
- Auth runs in the proxy for admin paths and `/(bn|en)/account` **only**, so
  public pages don't pay for a Supabase round trip per request. A signed-out
  visitor to `/account` goes to `/[lang]/login`, as does a non-staff login
  on `/admin`; an editor outside the post pages goes to `/admin/archive` (see
  Staff roles).
- **Staff and members are two separate logins** (`lib/supabase/session.ts`),
  so one browser can hold both. With one cookie, logging in or registering as
  a member threw the admin out, and an admin on the membership page was taken
  for a member. Staff keep Supabase's default cookie: `createClient()`.
  Members have `afm-member-auth`: **`createMemberClient()`**, browser and
  server, for anything a member does for themself (join, account, comments,
  member uploads, password recovery). The wrong client reads as signed out,
  not as an error. The browser one needs `isSingleton: false`, or the library
  hands back the staff client. `LoginForm` checks the password with a client
  that stores nothing, then fills the login the role calls for; staff who are
  members too get both, unless another member's is open.
- **Never `router.push()` followed by `router.refresh()` to an account page**:
  after registering or paying, the page stayed on "Registering…" for good
  (Next 16.2.9, seen in dev).
- Bilingual DB columns render through `pick(locale, bn, en)` — an empty English
  column means "not translated" and falls back to Bengali.
- The **wordmark** uses `pickBrand()` instead, which falls back to a per-locale
  default rather than to Bengali (otherwise `/en` would show the Bengali name
  forever).
- Internal links built from stored paths must carry the prefix: `/${locale}/contact`.
- **Search (SEO)**: every indexable public page builds its metadata with
  `pageMetadata()` (`lib/seo.ts`): its own canonical, the other language
  plus `x-default` (Bengali) as alternates, and complete Open Graph and
  Twitter cards. The `[lang]` layout deliberately sets **no** canonical: an
  inherited one once told Google that about, team, contact and membership
  were copies of the homepage. Next replaces, not merges, a page's
  `openGraph`, hence one helper that always sends all of it.
- A post with no English (`archiveLanguages`) names only `/bn`: its `/en`
  address points canonical at the Bengali one and the sitemap leaves it out.
- Structured data: the layout emits the foundation as `NGO` plus `WebSite`
  (from site settings only); post pages add `NewsArticle` / `Article` and a
  `BreadcrumbList`, dated by `event_date`, the date the post shows. Always
  through `jsonLd()`, which escapes `<`. No Offer/FAQ/rating markup: the
  membership copy promises things the site doesn't do yet.
- Default share cards `public/og/aidformen-{bn,en}.png` (1200×630) were drawn
  in headless Chrome from the site's fonts; a server image renderer can't
  shape Bengali. `public/logo.png` is the logo without the space in its name.
- `app/sitemap.ts` lists the public pages and every published post, rebuilt
  hourly; a new public page goes in its `pages` list. `app/robots.ts` keeps
  crawlers out of admin, API and account pages. The domain is verified in
  Google Search Console by a DNS TXT record in Vercel DNS: don't remove it.

## Data layer

- `lib/supabase/server.ts` wraps the client in React `cache()` — one client per
  render. Without it each caller re-ran the token refresh (~10 round trips for
  one homepage).
- Cookie writes from Server Components are swallowed on purpose; the proxy is
  what persists sessions, and this client only reads.

### Speed: region and caching (most visitors are in Bangladesh)

- Functions run in **Seoul (`icn1`, `vercel.json`)**, beside the Supabase
  project (`ap-northeast-2`). From Washington every query crossed the Pacific;
  a homepage took 2.5–3.5 s before its first byte.
- **Public reads are cached across visitors**: wrap them in `cachedPublic`
  (`lib/content/cache.ts`) and read with the cookie-free `createPublicClient()`
  (`lib/supabase/public.ts`). The cached function must **throw** on a failed
  read (`throwIf`) so an empty result is never stored; the wrapper returns
  the fallback for that request only.
- **Every admin mutation calls `refreshPublicSite(contentTags.…)`**
  (`lib/actions/shared.ts`) with the tags it changed — `updateTag` plus
  `revalidatePath("/", "layout")`. A new public reader needs a tag here and in
  every action that writes its table.
- Admin editors read **fresh** (`get…Fresh`, `getAll…`), never the cache: a
  form loaded from a stale cache would write old values back on save.
- With no cookies read, pages without `searchParams` render statically and
  are served from Vercel's edge. The homepage stays dynamic (`?about=full`).
- Cache keys carry the deployment id (`CACHE_GENERATION`): the data cache
  outlives deploys, and a cached function's key doesn't change when only the
  code it calls does, so a new field once came back missing and crashed the
  homepage. Readers of cached rows still use `?? []` for list fields.
- `getArchiveEntries` caches every published post in one entry; past Next's
  ~2 MB per-entry limit (around 100 posts) it silently stops caching.
- **RLS is the real access control.** Tables: `hero_content`, `carousel_images`,
  `site_settings`, `team_members`, `videos`, `archive_entries` /
  `archive_media`, `newsletter_subscribers`, `profiles`, `chatbot_settings`,
  `membership_settings`. `members` and `member_payments` are the exception:
  a member reads only their own rows, admins read all (see Membership);
  `archive_comments` likewise, with the public reading approved ones only
  through an RPC. Otherwise public read, admin write. `archive_media` is the
  exception to "public read published rows": it has no `is_published` of its own
  and tests its parent entry's instead.
- **Schema changes ship as a new numbered `.sql` file** in
  `supabase/migrations/`. App code has the anon key, plus the service key
  for one job only (creating staff sign-ins, see Staff roles), so DDL never
  runs from the app. Apply one by pasting it into the SQL editor, or — with the
  user's go-ahead, when the Supabase CLI is logged in — with
  `npx supabase db query --remote=<project ref> --file supabase/migrations/<file>.sql --yes`.
  **Never `supabase db push`**: the remote migration history is empty (all
  applied by hand), so it would re-run every migration, including the
  destructive ones. Write them to be safe to re-run. **0017 (retire forum) and 0019 (drop
  `activities`) have never been applied live**, so the forum tables, the
  `forum` bucket and its policies, and `activities` still exist; they are not
  harmless leftovers (old forum posts stay publicly readable). 0017's
  `forum_authors` view was worse: a postgres-owned view without
  `security_invoker` skips RLS, and with Supabase's default grants anon could
  read and **write** every profile through it. 0031 dropped it (Dec 2026).
  Any new view must be `with (security_invoker = true)` or have its grants
  revoked from `anon` and `authenticated`.

## Archive (Media Center + Research & Case Studies)

`archive_entries` is one row per item, shown in one of two public sections:

| Section (stored id) | Route | Subsection tabs (`?type=`) |
|---|---|---|
| Media Center (`press_media`) | `/[lang]/news` | `news_events` (event + mens_rights_news), `press_release`, `media_coverage` |
| Research & Case Studies (`news_archive`) | `/[lang]/research` | `case_study`, `report` |

- **The content type decides the section** (`sectionForContentType` in
  `lib/types/archive.ts`). The stored `section` column is written from it and
  never trusted on read; the old ids are kept so no CHECK constraint changes.
- Admin edits both on **one page**, `/admin/archive` (`ArchivePostsAdmin`):
  a section filter on the list (`?section=media|research` opens on one), and
  a Media Center / Research switch at the top of the post form that only
  changes the content type (switching back restores the post's old type).
  Every field shows for both sections, sources and the journalists' media
  kit included, and the public page shows the media kit on either.
  `/admin/research` redirects to `?section=research`.
- **Category is a fixed list** (`archiveCategories` in `lib/types/archive.ts`,
  the client's 16 topics), picked from a dropdown under the post type. It is
  still stored as text in `category` / `category_en`, so the public cards and
  filter needed no change; a post's pre-list category stays as an "(earlier)"
  option until someone picks another.
- Both routes render `ArchiveSectionPage`; detail pages live at
  `/news/[slug]` and `/research/[slug]` (one implementation, canonical follows
  the entry's section). Kind, topic, year and text filters run client-side.
- **Topic bar** (`TopicBar`): the 16 topics as chips under the page title,
  wrapping onto as many lines as needed (the client wanted every topic in
  view, not a sideways-scrolling row), those with posts first. Below `sm`
  only "All" and the first five show, with a "Show N more topics" toggle
  (opened already when a shared `?topic=` is one of the hidden ones); a pre-list category
  gets its own chip. Each topic has a stable `id` in `archiveCategories`,
  matched from either language by `archiveTopicId`; the choice is kept in
  `?topic=` with `history.replaceState` (no navigation), and the subsection
  tabs carry it along.
- **Pinned post** (`pinned_at`, migration 0032): the newest pin among the
  posts on show leads the page as `ArchivePinnedCard`, above the timeline,
  and is left out of the grid. Staff pin from the post list
  (`setArchivePinned`), which unpins the rest of that section. A timestamp,
  not a boolean, so moving a pinned post to the other section never clashes.

- **"Read more" beside a post** (`ReadMoreRail`): a navy panel with a small
  stage over four headlines. Pointing at or tabbing to a headline puts its
  cover on the stage, and a blurred copy lights the panel in its colours;
  phones and touch screens show small covers in the rows instead. Keep it
  under ~570px tall (a laptop shows 650–780px of page) or it can't follow the
  scroll. The light is dimmed so white text holds 4.5:1 over a pure white
  cover: re-measure before brightening it. `data-surface="dark"` gives a navy
  surface the lighter focus ring.
- **Share buttons give the short link** `/[lang]/p/<first 8 hex of the id>`
  (`archiveShortPath`), a Route Handler that 307s to the full address — a
  handler, not a page, so link-preview crawlers get a real redirect. New
  slugs are cut to ~50 chars at a word; saved posts keep theirs.
- `resolveArchiveEntry()` in `lib/types/archive.ts` applies the locale on the
  server so the filter component only ever sees display strings.
- An external video link is framed **only** if `toEmbedUrl` (`lib/embed.ts`)
  recognises the host — YouTube and Facebook (incl. m./web.facebook.com,
  rewritten to www). Anything else is offered as a link out instead of an
  iframe. `VideoEmbed` passes Facebook's player the frame's measured
  `width` / `height`: without them it crops the video to fill the frame,
  which is what made reels look stretched. Each video item may carry
  `vertical: true` (the editor's Wide / Upright choice, sent as
  `video_vertical`) for a 9:16 frame. The link can't tell: four of the first
  nine stored "reels" were 16:9, and those shrink to a strip in an upright
  frame, so wide is the default. The post editor's YouTube/Facebook menu beside each video link is
  not stored: `videoPlatform()` reads it back from the link.
- The homepage "Our recent work" section and the `activities` table are gone;
  migration 0019 drops the table. Recent work is published as archive entries.

### Homepage videos come from YouTube

`MediaSection` reads the channel's public Atom feed (`lib/content/youtube.ts`,
channel id `UCT-h0SZCzed5jHC-Daw1RCQ` = @AIDforMEN) — no API key, cached for an
hour, 4s timeout. Videos play in an in-page `<dialog>` (youtube-nocookie). The
`videos` table is only the fallback when the feed is unreachable, and has
no admin page any more (removed at the client's request, along with the
admin Media Library inventory; the public `/media-archive` stays). Its rows
still serve as the fallback; change them in the Supabase dashboard.
`i.ytimg.com` is allow-listed in `next.config.ts` for the thumbnails.

### Uploads never go through Server Actions

A Server Action request body is capped at **1MB**, which any real photograph
exceeds. Every admin uploader (`ImagePicker`, `MediaField`, `DocumentPicker`,
the archive editors) uploads **browser-direct to Supabase Storage** via
`lib/supabase/upload.ts`; the `media_admin_insert` storage policy is what
authorises the write. Don't reintroduce a server-side upload action.

Photos are **shrunk in the browser first** (`lib/images/prepare-upload.ts`,
called inside `uploadToMedia`): long edge capped at 2560px, re-encoded as WebP
(JPEG/PNG where Safari can't encode WebP), aspect ratio kept, EXIF — including
GPS — dropped. Editors may pick up to 40 MB; what is stored stays under 8 MB.
Public `next/image` tags only set `unoptimized` for URLs outside our storage
(`isOwnStorageUrl`).

## Admin interface language

The admin has its own বাংলা / EN switch (header), separate from the public
locale: cookie `ADMIN_LOCALE`, default `bn`.

- Client editors: `const t = copy[useAdminLocale()]` (`components/admin/AdminLocale.tsx`)
  with a module-level `copy = { bn: {…}, en: {…} }` beside the component — see
  `AdminHeader.tsx`. Server pages: `await getAdminLocale()`
  (`lib/i18n/admin-server.ts`).
- Every admin string goes in both languages. Error strings returned by server
  actions are still Bengali-only.

- A post lists **several original sources** (`archive_entries.sources`, jsonb
  `[{name, name_en, url}]`, migration 0022). The old `source_name` /
  `source_url` columns are still written from the first one.
- Likewise **several PDFs, videos and audios** (`pdfs` / `videos` / `audios`,
  jsonb `[{url, label, label_en}]`, migration 0023), edited box by box in
  `ArchiveListEditors.tsx`. `video_url` / `audio_url` are written from the
  first item (post kind, cards). Saving deletes an uploaded PDF/audio only
  when it is in **neither** new list — never by comparing `audio_url`.
- **Image adjuster** (`ImageCropDialog`): drag to position, zoom (slider,
  wheel, pinch, keys), pick 16:9 / 3:2 / 4:3 / 1:1 / original. It produces a
  new cropped file that uploads like any photo, so cropping is destructive —
  re-upload the original to undo. Opens on picking a cover or a single
  gallery photo; every saved image has "Adjust".

`ArchiveManager` (Media Center / Research posts) is deliberately small: the
slug, section and presentation kind are derived on save, and fields it no
longer shows (event notices, press-release text) are carried through untouched
so saving an older entry never erases them.

### AI translation (Bengali → English)

`translateToEnglish()` in `lib/actions/translate.ts` (admin-gated) sends a
keyed object of Bengali strings to **`claude-haiku-5-5`** in one call with a
JSON-schema output, and returns the same keys in English. HTML values keep
their tags and attributes. It shares `ANTHROPIC_API_KEY` with the chatbot.

- Every `BilingualField` / `EditorialTextField` has a "Translate with AI"
  button beside its language tabs (`TranslateButton`); it asks once before
  overwriting English that is already there.
- The post editor (`ArchiveManager`) has "Fill empty English with AI", on by
  default: on save it batch-translates the visible fields whose English is
  blank. A failed translation warns and saves anyway — the site falls back to
  Bengali, so translation must never block publishing.

## Membership (migration 0024)

Plans: `free`, `general` (admission + monthly or yearly dues), `lifetime`
(donor; an admin decides). Public pages `/[lang]/membership/<plan>`,
`/[lang]/join`, `/[lang]/account`; admin `/admin/members` (list, CSV/xlsx export),
`/admin/members/payments` (check Bangla QR payments), `/admin/members/settings`
(fees, QR image, pay-to details).

- The plan stored as `free` is called **"Primary member" / "প্রাথমিক সদস্য"**
  everywhere it is shown (the client's name, Dec 2026; it was "free member",
  and "online member" on its own page). Only labels changed: the id,
  `?plan=free`, `?standing=free` and `/membership/free` stay, and "Free" /
  "বিনামূল্যে" is still its price.
- `members` is one row per `auth.users` id. Members may write **only** profile
  columns (column-level grants). `plan`, `expires_at`, `member_no`,
  `member_code` and `designation` change only through the SECURITY DEFINER
  functions `approve_member_payment`, `reject_member_payment` and
  `admin_update_member` (admin-checked), so a member can't promote themself.
- `member_payments` has no insert grant: members submit through
  `submit_member_payment`, which prices the payment itself (admission is
  added until a first approved payment or a member code) and allows one
  pending payment per member. The client's amount is display only.
- Member IDs look like `AFM-2026-00001` (`member_no_seq`, Dhaka year),
  assigned on the first approval or an admin's plan change.
- Status (`free` / `active` / `expired` / `lifetime`) is **derived** by
  `memberStanding()` from `plan` + `expires_at`, never stored.
- Buckets: `member-photos` (public) and `member-payments` (private, signed
  links for admins). Uploads go browser-direct into `<uid>/…`
  (`lib/supabase/member-upload.ts`); the storage policies check the folder.
- Member-facing action errors are bilingual (the form sends `locale`); admin
  ones stay Bengali. Copy lives in `lib/i18n/membership.ts`.
- Exports leave out NID and address on purpose.
- `interests` now holds the client's **member roles** (`memberRoles`:
  general member, advisor, volunteer, media, research, legal, writer, donor);
  the column name predates the list.

### Member CRM, stage 1 (migration 0027)

- `profession` (single choice, `professions`), required on the join form,
  checked by shape only in the database. Choosing "Other" asks the member to
  write it (`profession_other`, migration 0029, required then and cleared
  otherwise); `professionLabel(id, locale, other)` shows "Other: Teacher". "Victim" is deliberately not a
  profession: people in a case go through the chatbot and the Problem feed.
- **Tags are derived, never stored** (`memberTags`): `priority` (advisor,
  volunteer or donor), `media_lead` (journalist wanting more than general
  membership), `researcher` (by profession). "New" is a rolling 30 days
  (`isNewMember`, `newSince`), not a calendar month.
- `/admin/members` (the client's reference: a "membership admin portal")
  reads top to bottom: four figures, the applicant queue, the district table
  and status bar, then the member directory. The page only reads
  (`getAllMembers`, `getMemberGrowth`, `getPaymentQueue("pending")`);
  `MembersDashboard` (`components/admin/members/`) draws it, so it can be
  shown with made-up rows when checking without an admin login. If the
  queue can't be read it says so and links to the payments page; it never
  shows an empty queue for a failed read.
- The district table and status bar each honour every filter but their own;
  filters `segment` (new + tags), `profession`, `role`, `standing=paid`,
  `district=none`. The filter form is keyed on the query, or its uncontrolled
  selects keep stale values after a click in the table. "Quick finds" chips
  and the status pills only set those filters. The directory shows 25 a page
  (`?page=`, kept out of `MemberFilters` so every filter link starts at page
  1); filter and page links end in `#directory`, or each click would land
  back at the top of a long page.
- The four figures (`MemberStatCards`) count up and draw `Sparkline`s
  (`components/admin/Sparkline.tsx`, plain SVG moved by `motion`) from
  `member_growth()`, not from the member list, which the API caps at 1000
  rows. They say only what is counted: dues are accepted payments, with no
  target; pending means payments, so general and lifetime only. A change is
  shown only when there is a base to compare with.
- Layout inside the admin follows **container queries** (`@container`,
  `@4xl:` …), not the viewport: the sidebar takes a share of the width, so
  viewport breakpoints put four cards in a row too early.
- **Applicant queue** (`ApplicantQueue`, on `/admin/members` and as the
  pending tab of `/admin/members/payments`): every pending payment, oldest
  first, eight a page, as a table from `@4xl` and cards below. Its rows come
  from `buildQueueItems` (`lib/members/queue-items.ts`), built on the server
  with every label already in the admin's language and the card data made
  once per payment: `MemberCardPreview` redraws whenever its data object
  changes identity.
- **Approval** happens in `ApprovalDialog`, never from the list: the row's
  Approve / Return buttons only open it, since approval hands out the next
  member number. It shows the applicant, their proof of identity and receipt
  (signed in one batch by `getPaymentQueue`, pending only), the payment, the
  card they will get (same `drawIdCard`, member ID masked) and what approving
  does. The decision sits in a footer that stays in view. After one, the next
  application opens with the result said at the top; a toast would sit under
  the dialog's top layer, so it is used only once the dialog has closed.
  A decision within 700 ms of an application appearing is ignored
  (`SETTLE_MS`): the next one opens under the pointer, and a double-click
  would approve it unseen.
- Things the reference showed that we don't claim: "verified" (we say whether
  a proof was given; a person checks it), SMS or email on approval (nothing
  is sent: the dialog offers Call / WhatsApp / Email), an admin note (the
  only note is the return reason, which the member sees).
- **The issued card is on the admin member page** (`/admin/members/<id>#card`):
  both sides, with the member's own downloads, drawn from `issuedCardData`
  (`lib/members/card-front.ts`) like `/account/card`. The result line after an
  approval, accepted payments and the directory link to it. A lapsed member's
  page says why there is no card.
- Opening one application: `#payment-<id>` in the address when the page
  loads (read once, then taken off the address a tick later, after the
  router has patched `history`), or `ReviewPaymentButton` from a member row
  on the same page, which asks the queue through a window event. A Next
  `<Link>` to a hash fires no `hashchange`.
- The admin header shows the 30-day count to admins only (one `head` count
  in the layout; RLS gives editors 0).
- Not built yet: priority score, coordinator role, donation/app analytics,
  importing the client's old form data.

### Collections, member record, re-contact (migration 0035)

From the client's AI-written spec of 27 Dec 2026, cut to what the site can do.
**0035 is not applied live yet** (30 Dec 2026): until it is, each reader below
says "could not be read" and names the migration, never zeros. Keep that: a
failed read must not look like an empty one.

- **`/admin/members/collections`**: one day's money (submitted, accepted,
  waiting, renewals due), a 7-day chart (`payment_days()`, Dhaka days, by when
  the member sent it; returned payments counted apart), day and method
  filters, the payment list (200 at most) and its CSV. `LiveRefresh` re-reads
  it every minute.
- **Member record drawer** (`components/admin/members/ledger/`): `LedgerHost`
  sits in `members/layout.tsx`; a `LedgerLink` opens it with a window event
  and stays a real link to the full page (before hydration, in a new tab).
  Its data comes from `/admin/members/<id>/ledger`, a route handler. Toasts
  sit under an open dialog, so results are said inside it.
- **No taka "due" is ever shown.** Membership is prepaid and lapses, so there
  is no debt: we show who lapsed, since when and what renewing costs. "Total
  paid" is what the site recorded, not old cash. The client's rule is still open.
- **`/admin/members/outreach`**: ready lists, saved lists (`member_segments`,
  a filter query with a name), a message with {name} and {expiry} filled in,
  then WhatsApp / Call / Log per person. The site sends **nothing**: WhatsApp
  opens with the text typed and a person presses send. Saving is offered only
  for a filter that is neither a ready list nor already saved.
- `member_contacts` is insert-only. Contacting is discouraged, not blocked,
  past `WEEKLY_CONTACT_LIMIT` (2 in 7 days) and between 21:00 and 09:00 Dhaka;
  both numbers are ours until the client gives theirs.
  `members.do_not_contact` hides the buttons and leaves the person out of the
  call-list CSV (`export?list=calls`).
- **`member_audit`** is written by triggers on `members` and
  `member_payments`, never by the app, and refuses update, delete and
  truncate. A new column worth tracking goes in the trigger's list.
- CSV files share `lib/reports/csv.ts` (formula-safe cells, phones kept as
  text, UTF-8 mark). A receipt's data comes from `lib/members/receipt-data.ts`
  for both the member's page and the drawer.
- On a link, wrap `buttonVariants({ variant: "outline" })` in `cn()`: unmerged,
  the base's transparent border wins and the outline disappears.
- Left out on purpose: push, SMS and the WhatsApp API (need an app or paid
  accounts), article submissions, two-person approval and new staff roles,
  age and upazila (the form doesn't ask). Filters run in memory: page in the
  database before tens of thousands of members.

### Joining: photo, proof of identity, bKash (migration 0028)

- **A free account is four fields and a photo** (name, mobile, email,
  password with a Show button; the photo since Dec 2026, also enforced by
  `saveMemberProfile` whenever the join form sends `plan`). **A paid plan
  also requires** profession, blood group, photo,
  proof of identity, TrxID and the payment receipt (client's rule, Dec 2026);
  district, roles, payer number and comments stay optional. Someone upgrading
  must add photo, profession, blood group and proof of identity first:
  `needsCardDetails` swaps the account page's payment form for a link to the
  profile, and `submitMemberPayment` refuses without them. Anyone who already
  has a member ID is never held up by it, and a member from before the rule
  can still save their profile without; what has been given can be changed but
  not removed (`saveMemberProfile`). `/account?pay=<plan>` marks these fields
  required on the profile form of someone who still needs them.
- **"Membership" in the nav and footer opens `/membership/free`** (the
  client's choice, Dec 2026: explain first, then the form). The homepage
  button (stored as the retired `/register`, mapped in `localizeHref`; its
  label is "Join as a volunteer") and the login page's "Become a member"
  still open `/join`. `JoinForm` shows a bar to `/account` when the visitor
  is already signed in (read in the browser; the page stays static).
- A **proof of identity** is an NID, passport or birth certificate
  (`id_document_type` + `id_document_path`). NID is preselected; the other two
  are for people without one.
- The document lives in the private `member-documents` bucket under
  `<uid>/…`, opened by signed link (admin member page, the payment queue,
  the member's own "View"). A CHECK keeps the stored path in the member's own folder. Never
  on the card, the verify page or the exports.
- **`/join` is a sheet on a pad** (`MembershipPad`) over a plain navy band,
  lit softly from above (`BandGlow`, shared with `/membership`; the engraved
  rosette that was there distracted the client, so keep it plain): small logo, title,
  language switch, then the form. The form **shows the membership and doesn't
  ask** (the client's choice, Dec 2026): `ChosenPlan` names the plan from
  `?plan=`, with its card in miniature and "Change" back to
  `/membership/<plan>`. It carries the hidden `plan` field, which is what
  makes `saveMemberProfile` enforce the plan's rules. A bare `/join` is the
  primary plan, so nobody lands on a payment they didn't pick; the address is
  the only place the plan lives, hence `JoinLocaleSwitcher`, which keeps it.
  `PadSection` puts the section name left of its fields from
  `lg` and ticks it once its required fields are filled (`readProgress`). The
  client had the letterhead and the live draft profile taken out to shorten
  it; don't bring them back. `NavBar` returns null on that path, so the logo
  is the way home.
- `JoinForm` is one set of uncontrolled fields. An error clears as soon as
  its field is edited (`errorOf`).
- Photo, proof and receipt are `UploadRow`s; the profile form keeps its own
  photo box and `IdDocumentPicker`. Both forms share `ProfessionField` and
  `RoleChips` (`InvolvementFields` is the two together).
- **Comments** on the form are `members.remarks` (migration 0034), shown on the
  admin member page. `saveMemberProfile` sends the column only when something
  was written, so the profile form, which doesn't ask, never erases it.
- Uploads need a signed-in folder, so `JoinForm` keeps the picked files in
  state and uploads them **after** `signUp` (email confirmation is off; if it
  is turned on, the profile form collects them later). The file inputs have
  no `name`, so FormData never carries a photo into a Server Action.
- A paid plan pays **on the join form** by the Bangla QR (BRAC Bank
  PaySmart; any bKash/Nagad/bank app scans it) once
  `membership_settings.qr_image_url` or `pay_to_number` is set: app used and
  TrxID and receipt required, payer number optional. The form checks the
  receipt, but `context=join` lets `submitMemberPayment` accept a payment
  whose receipt failed to upload: by then the money is sent. Without either the block is hidden and payment happens from
  `/account?pay=…` as before. Set them in `/admin/members/settings`, not by
  SQL: the join page reads settings through the public cache.
- **Submitting ends on the receipt** (`/[lang]/account/receipt/<payment id>`,
  `PaymentOutcome`): the receipt beside the front of the ID card, also linked
  from the account page. The receipt (`lib/members/receipt.ts`) is drawn on a
  canvas like the card, with PDF and PNG downloads; its number is the first 8
  hex of the payment id, and its status follows the payment. Until approval
  the card comes from `cardFrontData` with a `stamp` across it and no number,
  drawn into the image so a saved copy can't pass for a real card. A free
  account has neither and goes to `/account`.
- In Bengali the member card is "পরিচয়পত্র", so the document is
  "পরিচয়ের প্রমাণ" — keep them apart.

### What each membership includes (`/membership/<plan>`)

- **`/[lang]/membership/<plan>`** explains one plan, and the three link to
  each other. The page that compared all three, `/[lang]/membership`, was
  removed at the client's request: it 308s to `/membership/free`
  (`redirects()` in `next.config.ts`), and is out of the sitemap and the
  chatbot's page list.
- Top to bottom: "Already registered? Log in" (`AccountLink` with `hint` and
  `solid`; "My account" once signed in, read in the browser so the page stays
  static), the plan switch, the **sample card** (`SampleCard`) and price, a
  strip of five short answers, the join button, the other two plans. The
  explanations sit behind **"Read more"** under the strip (`ReadMoreDialog`;
  the client found them too long on the page, Dec 2026): "What you get" (the
  foundation's five details) and "How to join" (three steps, our text,
  `steps` in `membership-compare.ts`: keep them to what the site does). The
  text is server-rendered into the closed `<dialog>`, so search engines still
  read it; don't mount it on open.
- `PlanStage` animates moving between plans: it remembers the last plan shown
  in module state, so the card and text come in from the side the visitor
  moved to and the switch's white highlight glides across. Icons follow the
  details by position (`benefitIcons`), so reordering the text means
  reordering them. Prices come from `planPrices`
  (`lib/members/plan-price.ts`). `/join` has the same "Log in" link and a
  "What each membership includes" link to `/membership/free`.
- The samples are one SVG each in CR80 units (1012 × 638), with a made-up
  member: portraits generated in Google Flow
  (`public/membership/sample-*.webp`, 480 × 600, no real person; the client
  wanted human faces, not drawings), "নমুনা / SAMPLE" across the photo,
  member ID `AFM-2026-00000`
  (never issued: the sequence starts at 1). Free is a white digital pass with
  no QR, general navy, lifetime struck in gold with a passing sheen
  (`animate-card-sheen`, off with reduced motion). The QR is drawn on the
  server and opens `/join?plan=<plan>`. `ChosenPlan`'s chip copies the three
  looks.
- The general and lifetime samples are what members download: `drawIdCard`
  draws the same card on canvas, and both share their shapes (rosette,
  waves, crown, ribbon, dotted QR) through `lib/members/card-art.ts`. Change
  one and check the other. Free members still get no card or pass at all.
- The text lives in `lib/i18n/membership-compare.ts`, apart from
  `membership.ts` so the join form doesn't ship it. The Bengali is the
  client's wording, kept as written. They say "paid member" where the form
  and card say general: that page shows both.
- **It promises things the site doesn't do yet** (Dec 2026): the app and its
  notifications, comments by free members (`submit_archive_comment` takes
  active paid members only), members submitting writing, the change to free
  after 3 unpaid months (a membership simply lapses on `expires_at`), golden
  and platinum advisor cards, the special panel, pre-approved posting, and
  applying as an advisor without paying (the form asks for a donation).

### No duplicate members (migration 0030)

- Email: Supabase Auth already refuses a second account per address.
- Phone: a unique index on `members.phone` (already pinned to 01XXXXXXXXX,
  so "+880…" variants can't slip past). `saveMemberProfile` turns its 23505
  into a bilingual message.
- `checkJoinDetails` runs **before** `signUp`, so neither a bad email nor a
  number in use leaves a login with no profile. Email: typo and throwaway
  rules in `lib/members/email-check.ts` (a block-list: work addresses are
  welcome), then an MX lookup for unlisted domains (2.5 s, fails open; a
  "null MX" counts as no mail). Parked typo domains like gamil.com DO have
  MX records, which is why the typo rules come first.
- The phone lookup (`member_phone_taken`) tells whether a number belongs to a
  member, so it is service-role only, behind a 30-per-10-minutes IP limit
  (`chat_rate_allow`), and skipped past the limit. That is the service key's
  second job, after creating staff sign-ins.
- All of this is a form guard: `signUp` goes from the browser straight to
  Supabase. The unique index is the real control.

### Tier 2: cards, comments, growth, renewals (migration 0025)

- **ID card** (`/[lang]/account/card`, only when `hasIdCard`): drawn on a
  canvas in the browser (`lib/members/id-card.ts`), 1012×638 px = CR80 at
  300 dpi, because the browser shapes Bengali and server PDF libraries
  don't. It waits on `document.fonts.load`, reads colours from hidden token
  swatches, loads the photo `crossOrigin="anonymous"` (or the canvas taints)
  and offers PDF (pdf-lib, two card-size pages), PNG and print. Navy for
  general, struck gold for lifetime, matching the /membership samples; the
  QR is on the front (small) and the back (large), dots that still scan at a
  third of print size. Card dates print short (`formatCardDate`, 17.12.2027).
  Previews built by `cardFrontData` (receipt, payment queue) pass
  `verifyUrl: null` and get a blank tile, never a QR that checks nothing; an
  unapproved one carries a red tape band (`stamp`), since faint red lettering
  vanished on the navy card. An SVG used as a photo needs `width`/`height` on
  its `<svg>`: a sizeless image draws nothing on canvas.
- **The card's QR opens `/[lang]/v/<verify_token>`**, never the member ID:
  IDs are sequential, so a lookup by ID would publish a scrapeable member
  list. `verify_token` is 16 hex, in no grant; `verify_member_card()` returns
  only the printed fields. "Reissue card" (admin member page) issues a new
  token so a lost card stops verifying. QR uses `qrcode`; the origin is
  `SITE_ORIGIN` (`lib/site.ts`) in production, the current origin in dev.
- **Comments** (`archive_comments`): active general and lifetime members
  only, hidden until approved at `/admin/comments`. Members submit through
  `submit_archive_comment()` (max five pending each) and may withdraw only
  pending ones; the public reads `approved_archive_comments()` through the
  cached `getApprovedComments`. Only the admin actions call
  `refreshPublicSite(contentTags.comments)` — a member must never be able to
  trigger a site-wide refresh. A delete by hand (a member or auth user in
  the dashboard) skips that refresh; the comment shows until the entry's
  10-minute expiry. The post page stays shared, so
  `CommentComposer` works out who is signed in in the browser.
- Our own SQLSTATEs are **P0010–P0012**. Avoid P0002–P0004: P0004 is
  `assert_failure`, which `when others` can't catch.
- **Growth** (`/admin/members/growth`): `member_growth()` aggregates by Dhaka
  day in the database (the API's 1000-row cap would undercount);
  `buildGrowthSeries` (`lib/members/growth.ts`) buckets by day or month.
- **Renewals**: `isExpiringSoon` (30 days, member banner on `/account`) and
  `needsRenewal` (also lapsed within 60 days; admin `?standing=renewal`, with
  Call / WhatsApp links on the member page). No email — that needs SMTP.

## Staff roles (migration 0026)

| Role | Stored as | Can |
|---|---|---|
| Superadmin | `role = 'admin'` + `can_manage_admins` | Everything, plus `/admin/access`: create admin/editor accounts, change or remove their role |
| Admin | `role = 'admin'` | The whole admin panel |
| Editor | `role = 'editor'` | Media Center and Research posts only: write, publish, edit any post, upload their files, AI translation |

- `is_admin()` still means `role = 'admin'`, so every older policy keeps
  editors out. `can_post()` (admin or editor) opens `archive_entries` /
  `_media` / `_attachments` and the `media` bucket's `archive/`, `audio/`
  and own-upload `documents/` folders. **`can_post()` must stay executable by
  `anon`**: the public read policies call it, and without the grant every
  signed-out read of posts fails.
- Editors are kept to the post pages by a **default-deny allow-list** in the
  proxy (`editorMayOpen`, `lib/auth/staff.ts`); the sidebar only mirrors it.
  Post actions, translation and media deletes use `requireStaff()`; all
  other actions stay `requireAdmin()`.
- **Creating an account** needs `SUPABASE_SERVICE_ROLE_KEY` (server only,
  `lib/supabase/admin.ts`). It only calls `auth.admin.createUser` (and
  `deleteUser` if the next step fails). The role is then set by
  `admin_set_staff_role()` with the superadmin's own session, so the
  database checks it and writes `admin_access_audit`. The temporary password
  travels in FormData: the dev server logs plain arguments of server actions.
- New accounts carry `user_metadata.must_change_password`; the proxy holds
  them on `/admin/password` until they choose their own password.
- Superadmins are added and removed only in the database. Nobody can change
  their own role (P0013). The 0011 functions (`promote_admin_by_email` …)
  are unused now but kept.

## Server actions

Every mutation lives in `lib/actions/`, is gated, and returns one shape:

```ts
type ActionResult<T> = { ok: true; data?: T } | { ok: false; error: string }
```

- Gate with `requireAdmin()` (or `requireStaff()` for posts,
  `requireAdminManager()` for staff access) from
  `lib/actions/shared.ts` — defence in depth on top of RLS, and it turns an
  opaque RLS rejection into a message the user can act on.
- Wrap the body in `guarded()` so a `FieldError` becomes `{ ok: false }` instead
  of a crash.
- Read fields with the helpers there (`requiredText`, `optionalText`,
  `hrefField`, `urlField`, `enumField`, …) rather than touching `FormData`
  directly — `hrefField` is also what stops a stored `javascript:` URL reaching
  an `href`.
- Error strings are user-facing Bengali.
- A `"use server"` file may export **only async functions**. A non-function
  export breaks every importer at runtime and `npm run build` does not catch it.

## Design system

`app/globals.css` is three layers: primitives (`@theme`) → semantic (`:root` /
`.dark`) → a bridge that publishes them as Tailwind utilities. Each name is
declared exactly once; duplicating one silently kills the brand colour.

- **Colours only via tokens** — `brand-*`, `ochre-*`, `ink-*`, `gold-*` (the
  lifetime card's metal, nothing else),
  `danger|success|warning` (+ `-soft` / `-line` / `-strong`), or the semantic
  names (`surface`, `surface-sunken`, `foreground`, `border`). **No raw hex in
  components.**
- Tailwind emits a theme variable only when some class uses it, so a token
  read through `var()` in a `style` prop can be missing (the gold card once
  rendered black). Give SVG gradient stops a class instead:
  `className="[stop-color:var(--color-gold-400)]"`.
- Type scale is tuned for Bengali: base is **17px** with 1.75 line-height,
  because Bengali sets optically smaller than Latin and matras need vertical
  room. Headings take `font-display`.
- **Focus is styled once globally** (`:focus-visible` in `globals.css`). Never
  add or remove a per-component focus ring.
- Touch targets ≥ 44px — `size="md"` on Button is `h-11`; `lg` is `h-13`.
- Transitions 150–250ms via the `transition-ui` utility.
- Ochre is reserved for the single highest-intent CTA on a view.

### Contrast is load-bearing, not decorative

The hero has no scrim: the frosted panel's `bg-brand-950/70` is the only thing
making its white text legible (6.19:1 heading / 5.71:1 body over a blown-out
photo). Do not lower that alpha to make it "glassier" without re-measuring.
`backdrop-blur` softens the photo but does **not** lower its luminance, so blur
contributes nothing to contrast.

When re-measuring, resolve the colour **through the browser** — composite it
onto a backdrop in a canvas and read the pixel. Tailwind emits `oklab(...)`, and
parsing those components as sRGB gives a confidently wrong answer.

## Chatbot

- `app/api/chat/route.ts` streams plain text. The key (`ANTHROPIC_API_KEY`,
  `.env.local`, gitignored) never leaves the server. Public route, so it is
  size-capped and rate limited (12/min/IP, in-process — a spend guard, not a
  security control).
- **Help first, ask little** (`lib/chat/prompt.ts`). The bot used to answer a
  problem with a list of questions: the brief opened with an intake script
  (name, address, documents) and the prompt said "answer only from the
  brief". Now the rules say: steps first, at most one question, never ask
  for name/phone/address/documents (the chat form took name and phone), and
  general practical steps are allowed; section numbers, deadlines, fees and
  "file this case" are not, unless the reference or a post states them.
  Contact details once a conversation, then "the number above".
- The brief is admin-authored at `/admin/chatbot` and injected between explicit
  markers, labelled as data. The rules tell the model to ignore any intake
  script, sample reply or placeholder in it but keep its facts (e.g. which
  services are paid); a brief that still carries a script can leak it on a
  bare greeting, so keep scripts out of it.
- **The bot reads the site**: every published post (40 newest) goes into the
  cached prompt as link + type/topic/date + an excerpt
  (`sitePostsBlock`, `lib/chat/site-knowledge.ts`; the English body when there
  is one, since Bengali costs ~4× the tokens), plus the site's contact details
  and four pages (`chatSitePages`). Per turn, `relatedPosts` scores posts
  against the visitor's last three messages (title/topic hits weigh 3×, crude
  stemming) and names the best three in the uncached block after the
  breakpoint; the model judges the fit. Without that nudge it rarely linked
  the matching case study. Post links are the short `/[lang]/p/<8 hex>` form;
  the public layout adds every post and page path to the widget's link
  allow-list.
- Model params differ per model — see `chatModels` in `lib/types/chatbot.ts`.
  Haiku 4.5 **rejects** `effort`. Add new models to that table, not inline.
- History is the last `2 × max_turns` messages, trimmed to start on a user
  turn. `max_tokens` is 2000: Bengali runs ~6 tokens a word.
- Cost (Haiku 4.5, Dec 2026): the cached prompt is ~10.8k tokens in Bengali,
  ~7k in English, so caching now works (Haiku's minimum is 4096). Per 1000
  messages: **~$17 cold / ~$4.50 warm (bn), ~$10 / ~$2 (en)** — was $3.52
  before posts went in. The cache lives 5 minutes, so at a few chats a day
  most first messages are cold. Posts are the bulk (~6.5k tokens in bn): trim
  `POST_LIMIT` / `EXCERPT_CHARS` if spend matters.
- Test prompt changes **offline** (a script calling the SDK with
  `systemPrompt` + `visitorPrompt`), never through `/api/chat`: every chat
  there becomes a real Problem-feed row.
- Replies render through `components/chat/ChatMarkdown.tsx` — a tiny renderer
  for the subset the model emits. React nodes only, never
  `dangerouslySetInnerHTML`.
- **Article links** (`chatbot_settings.article_links`, migration 0033): up to
  ten per problem type (`chatCategories`), edited on `/admin/chatbot`. Pages
  on this site only, stored without the `/bn`|`/en` prefix
  (`siteArticlePath`, `lib/chat/article-links.ts`). Every link goes into the
  prompt grouped by type and the model picks: the stored category is tagged
  after the reply, too late to choose by. `ChatMarkdown` makes
  `[title](path)` clickable only when the path is on that list (new tab: the
  chat lives only in page memory); anything else stays plain text. Each link adds ~100 input tokens to every message (~$0.10 per 1000
  messages on Haiku 4.5); a full 80 is ~8k tokens.

### Intake and the Problem feed

- Visitors give only name and phone. The **problem category is Claude's
  reading**, never asked: ids live in `chatCategories` (`lib/types/chatbot.ts`)
  and `public.chat_category_ids()` (migration 0020) — add a new one to both
  and describe it in the tagger's prompt. "unclear" is stored as null.
- After each stored exchange, `/api/chat` runs `tagConversation()`
  (`lib/chat/tagging.ts`) inside `after()`: `claude-haiku-5-5` with a JSON
  schema reads the chat and writes the category, age, occupation, a bn/en
  summary and a "looks fake" flag through the token-gated
  `tag_chat_conversation` RPC. It never delays or breaks the reply.
- `/admin/cases` is the Problem feed: Dhaka days, flagged chats left out of
  every count, an admin's `suspicious_override` beats the AI flag, CSV at
  `/admin/cases/export` with the same filters.
- Chats are **kept indefinitely** (`history_retention_days` null, migration
  0021); a number in the Chatbot settings brings automatic deletion back.
- `/admin/reports` is the yearly view: totals, monthly columns, a growth line
  of different numbers, and heat tables of problem type × month / age band /
  occupation (`components/admin/ReportCharts.tsx`, plain SVG/CSS, no library).
- AI summaries of any date range: `summarizeRange()` (`lib/actions/chat-summaries.ts`)
  writes from the figures plus each chat's one-line summary, cached in
  `chat_range_summaries` until the count of chats in the range changes.
  `RangeSummary` writes one automatically when the card mounts.
- Exports: `/admin/cases/export` (CSV, or `?format=xlsx` with breakdown sheets)
  and `/admin/cases/research` (anonymous: per-file IDs, month, age band, no
  summaries, counts under 5 hidden). PDF is the browser's print of the Reports
  page — server PDF libraries don't shape Bengali.
- Chat endpoints run `isBot()` (Vercel BotID, `instrumentation-client.ts`) and
  `withinSharedLimit()` (`lib/chat/guard.ts`, counted in the database across
  servers). `proxy.ts` must keep excluding BotID's `/149e9513-…/` paths.
- Case documents: visitors attach photos (turned into one PDF in the browser)
  or PDFs; they upload browser-direct to the private `case-documents` bucket
  into `<conversation id>/<token>/`, which the storage policy checks, then
  `/api/chat/document` records them. Admins get one-hour signed links in the
  feed. Deleting a conversation row does not delete its files.

## Verifying UI work

Run the dev server through the preview tool and **measure in the browser rather
than eyeballing** — read back geometry, computed styles and contrast with
`javascript_tool`, check both mobile (375) and desktop, and check the breakpoint
edge when a change is breakpoint-scoped.

Note `overflow-hidden` on the hero photo section is load-bearing: it clips
`HeroSlider`'s `1.04 → 1` zoom. Anything that must straddle the section's bottom
edge has to live outside it as a sibling with a negative top margin.

## Conventions

- Comments explain **why**, not what.
- Match the surrounding file's density and idiom.
