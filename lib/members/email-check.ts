/**
 * Email domain checks for the join form. Pure, so the form can warn before
 * anything is sent; `checkJoinDetails` repeats them on the server and adds a
 * mail-server (MX) lookup for every domain not listed here.
 *
 * A block-list, not an allow-list: journalists, lawyers and academics often
 * join with a work address (…@prothomalo.com, …@du.ac.bd), so any domain that
 * really receives mail is accepted. What is refused:
 *  - misspellings of the big providers, many of which are parked domains that
 *    DO accept mail (gamil.com has an MX record), so a lookup alone misses them;
 *  - throwaway inboxes.
 */

/** Accepted without a lookup. Also the list shown to the client. */
export const commonEmailDomains = [
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "ymail.com",
  "rocketmail.com",
  "hotmail.com",
  "outlook.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "zoho.com",
  "gmx.com",
  "mail.com",
  "email.com",
  "yandex.com",
] as const;

const common = new Set<string>(commonEmailDomains);

/** Misspelled often enough to name outright, beyond what the distance check catches. */
const knownTypos: Record<string, string> = {
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.om": "gmail.com",
  "gmai.com": "gmail.com",
  "gmail.comm": "gmail.com",
  "g.mail.com": "gmail.com",
  "yahoo.co": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "hotmail.co": "hotmail.com",
  "hotmil.com": "hotmail.com",
  "outlook.co": "outlook.com",
  "live.co": "live.com",
  "icloud.co": "icloud.com",
};

/** Close misspellings of these are refused with a suggestion. */
const fuzzyTargets: { domain: string; reach: number }[] = [
  { domain: "gmail.com", reach: 2 },
  { domain: "hotmail.com", reach: 2 },
  { domain: "outlook.com", reach: 2 },
  { domain: "yahoo.com", reach: 1 },
  { domain: "icloud.com", reach: 1 },
];

export const disposableEmailDomains = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamail.net",
  "sharklasers.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "tempmailo.com",
  "yopmail.com",
  "trashmail.com",
  "getnada.com",
  "dispostable.com",
  "maildrop.cc",
  "throwawaymail.com",
  "fakeinbox.com",
  "mailnesia.com",
  "emailondeck.com",
  "moakt.com",
  "mohmal.com",
]);

/** Optimal string alignment distance: a swapped pair ("gamil") counts as one edit. */
function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

export type EmailDomainProblem =
  | { kind: "typo"; suggestion: string }
  | { kind: "disposable" };

export function emailDomain(email: string): string {
  return email.trim().toLowerCase().split("@").pop() ?? "";
}

export function isCommonEmailDomain(domain: string): boolean {
  return common.has(domain);
}

/** A likely typo (with the address it probably meant) or a throwaway inbox; null when neither. */
export function emailDomainProblem(email: string): EmailDomainProblem | null {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.lastIndexOf("@");
  if (at < 1) return null;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  if (common.has(domain)) return null;
  if (disposableEmailDomains.has(domain)) return { kind: "disposable" };

  const suggest = (fixed: string): EmailDomainProblem => ({ kind: "typo", suggestion: `${local}@${fixed}` });

  if (knownTypos[domain]) return suggest(knownTypos[domain]);
  for (const target of fuzzyTargets) {
    if (editDistance(domain, target.domain) <= target.reach) return suggest(target.domain);
  }
  // ".con", ".cmo", ".comm" … on any domain: no such TLD, the writer meant .com.
  const tld = domain.match(/\.(con|cmo|ocm|vom|xom|coom|comm|cpm)$/);
  if (tld) return suggest(`${domain.slice(0, -tld[0].length)}.com`);
  return null;
}
