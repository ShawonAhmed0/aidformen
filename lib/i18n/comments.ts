/** Strings for comments under Media Center and Research posts. */

const bn = {
  title: "মন্তব্য",
  count: (n: string) => `${n}টি মন্তব্য`,
  empty: "এখনো কোনো মন্তব্য নেই।",
  label: "আপনার মন্তব্য",
  placeholder: "সম্মানজনক ভাষায় আপনার মতামত লিখুন…",
  help: "প্রশাসক অনুমোদন করলে মন্তব্যটি প্রকাশিত হবে।",
  submit: "মন্তব্য পাঠান",
  submitting: "পাঠানো হচ্ছে…",
  sent: "মন্তব্য পাঠানো হয়েছে। অনুমোদনের পর প্রকাশিত হবে।",
  yours: "আপনার অপেক্ষমাণ মন্তব্য",
  awaiting: "অনুমোদনের অপেক্ষায়",
  returned: "প্রকাশ করা হয়নি",
  withdraw: "তুলে নিন",
  signedOut: "সক্রিয় সাধারণ ও আজীবন সদস্যরা মন্তব্য করতে পারেন।",
  login: "লগইন করুন",
  becomeMember: "সদস্য হোন",
  notEligible: "মন্তব্য করতে সক্রিয় সাধারণ বা আজীবন সদস্যপদ লাগে।",
  renewOrJoin: "সদস্যপদ দেখুন",
  errLength: "মন্তব্য ২ থেকে ২০০০ অক্ষরের মধ্যে লিখুন।",
  errFailed: "মন্তব্য পাঠানো যায়নি। আবার চেষ্টা করুন।",
  checking: "লোড হচ্ছে…",
};

export type CommentsCopy = typeof bn;

const en: CommentsCopy = {
  title: "Comments",
  count: (n: string) => `${n} ${n === "1" ? "comment" : "comments"}`,
  empty: "No comments yet.",
  label: "Your comment",
  placeholder: "Share your view, respectfully…",
  help: "Your comment appears once an administrator approves it.",
  submit: "Post comment",
  submitting: "Sending…",
  sent: "Comment sent. It will appear once approved.",
  yours: "Your comments awaiting approval",
  awaiting: "Awaiting approval",
  returned: "Not published",
  withdraw: "Withdraw",
  signedOut: "Active general members and lifetime members can comment.",
  login: "Log in",
  becomeMember: "Become a member",
  notEligible: "Commenting needs an active general or lifetime membership.",
  renewOrJoin: "See membership",
  errLength: "Write between 2 and 2000 characters.",
  errFailed: "The comment couldn't be sent. Try again.",
  checking: "Loading…",
};

export const commentsCopy: Record<"bn" | "en", CommentsCopy> = { bn, en };
