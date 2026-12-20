import type { MemberPlan } from "@/lib/types/members";

/**
 * What each membership includes: the text of /membership. The Bengali is the
 * foundation's own wording, kept as written; the English is our translation.
 * Apart from membership.ts, which the join form ships to the browser.
 *
 * The foundation calls the free plan "online member" and the general plan
 * "paid member"; the form and the card say free and general, so the page
 * shows both names side by side.
 */

type Compare = {
  title: string;
  intro: string;
  noCard: string;
  /** At a glance: one short answer per plan. */
  rows: ({ label: string } & Record<MemberPlan, string>)[];
  plans: Record<
    MemberPlan,
    {
      /** The foundation's name for it. */
      title: string;
      forWhom: string;
      apply: string;
      details: { title: string; body: string }[];
    }
  >;
  detailsTitle: string;
  freeNote: string;
  lifetimeNote: string;
};

const bn: Compare = {
  title: "কোন সদস্যপদে কী পাবেন",
  intro: "তিন ধরনের সদস্যপদের ফি, পরিচয়পত্র ও অধিকার পাশাপাশি দেখে নিন।",
  noCard: "আইডি কার্ড নেই",
  freeNote: "কোনো মাসিক ফি নেই",
  lifetimeNote: "যেকোনো পরিমাণ",
  rows: [
    {
      label: "মূল সুবিধা",
      free: "কমেন্ট ও অ্যাপ নোটিফিকেশন",
      general: "আইনি সংকটে অগ্রাধিকার ভিত্তিতে সহায়তা",
      lifetime: "ওয়েবসাইটের বিশেষ প্যানেলে পরিচিতি",
    },
    {
      label: "আইডি কার্ড",
      free: "নেই",
      general: "QR-ভেরিফায়েড কার্ড",
      lifetime: "বিশেষ QR-ভেরিফায়েড কার্ড",
    },
    {
      label: "কমিটি ও ভোটাধিকার",
      free: "নেই",
      general: "কমিটিতে আবেদন, শর্ত পূরণে ভোটাধিকার",
      lifetime: "সিদ্ধান্ত ও নীতিনির্ধারণে বিশেষ ভূমিকা",
    },
    {
      label: "লেখা প্রকাশ",
      free: "অনুমোদন সাপেক্ষে",
      general: "অনুমোদন সাপেক্ষে",
      lifetime: "নির্বাচিত উপদেষ্টারা সরাসরি",
    },
    {
      label: "সদস্যপদ শুরু",
      free: "সঙ্গে সঙ্গে",
      general: "পেমেন্ট যাচাইয়ের পর",
      lifetime: "কোর কমিটির অনুমোদনের পর",
    },
  ],
  detailsTitle: "বিস্তারিত",
  plans: {
    free: {
      title: "অনলাইন মেম্বার",
      forWhom: "যাঁরা কোনো আর্থিক খরচ ছাড়াই এইড ফর মেন ফাউন্ডেশনের আদর্শের সাথে যুক্ত থাকতে ও সচেতনতা বাড়াতে চান।",
      apply: "অনলাইন মেম্বার হিসেবে যুক্ত হোন",
      details: [
        { title: "ফি", body: "সম্পূর্ণ বিনামূল্যে (কোনো মাসিক ফি নেই)।" },
        {
          title: "অ্যাপ ও নোটিফিকেশন",
          body: "অ্যাপ ডাউনলোড করে সংগঠনের সকল কার্যক্রম ও আপডেটের নিয়মিত নোটিফিকেশন পাবেন।",
        },
        {
          title: "পড়া ও মতামত (Comments)",
          body: "ওয়েবসাইটের সকল লেখা, প্রতিবেদন ও নিবন্ধ পড়তে এবং সেগুলোতে কমেন্টস করার অধিকার পাবেন।",
        },
        {
          title: "লেখা ও গবেষণা জমা",
          body: "আপনি চাইলে আপনার যেকোনো লেখা বা গবেষণা সাবমিট করতে পারবেন; অ্যাডমিন প্যানেলের অনুমোদন সাপেক্ষে তা ওয়েবসাইটে প্রকাশিত হবে।",
        },
        {
          title: "সীমাবদ্ধতা",
          body: "অনলাইন মেম্বাররা কোনো অফিশিয়াল আইডি কার্ড, ভোটাধিকার বা কমিটিতে পদ পাওয়ার যোগ্য হবেন না।",
        },
      ],
    },
    general: {
      title: "পেইড মেম্বার",
      forWhom: "যাঁরা নিয়মিত অবদানের মাধ্যমে সংগঠনের সক্রিয় অংশীদার হতে এবং অগ্রাধিকারভিত্তিক সুবিধা পেতে চান।",
      apply: "পেইড মেম্বার হিসেবে আবেদন করুন",
      details: [
        {
          title: "ফি ও নবায়ন",
          body: "নির্ধারিত মাসিক ফি প্রযোজ্য। (টানা ৩ মাস পেমেন্ট বকেয়া থাকলে সদস্যপদ স্বয়ংক্রিয়ভাবে ‘অনলাইন মেম্বার’-এ পরিবর্তিত হবে।)",
        },
        {
          title: "QR-ভেরিফায়েড আইডি কার্ড",
          body: "প্রিন্টযোগ্য ডিজিটাল আইডি কার্ড পাবেন। কার্ডের QR কোড স্ক্যান করলে ওয়েবসাইটে সরাসরি আপনার লাইভ সদস্যপদ ও স্ট্যাটাস দেখা যাবে।",
        },
        {
          title: "অ্যাপ, কমেন্টস ও লেখা প্রকাশ",
          body: "অ্যাপ নোটিফিকেশন ও কমেন্ট করার সুবিধাসহ অনুমোদন সাপেক্ষে আপনার লেখা ও গবেষণা ওয়েবসাইটে প্রকাশ করতে পারবেন।",
        },
        {
          title: "কমিটি ও ভোটাধিকার",
          body: "সংগঠনের বিভিন্ন কমিটিতে যুক্ত হওয়ার জন্য আবেদন করতে পারবেন এবং নির্দিষ্ট শর্ত ও মেয়াদ পূরণ সাপেক্ষে পর্যায়ক্রমে ভোটাধিকার লাভ করবেন।",
        },
        {
          title: "মামলা-মোকদ্দমা ও সংকটে অগ্রণী ভূমিকা",
          body: "আইনি জটিলতা বা মামলা-মোকদ্দমার শিকার হলে পেইড মেম্বারদের ক্ষেত্রে সংগঠন অগ্রাধিকার ভিত্তিতে দিকনির্দেশনা, কাউন্সেলিং, প্যানেল আইনজীবীর সমন্বয় ও অ্যাডভোকেসি সহায়তা প্রদান করবে। এর পাশাপাশি প্রয়োজনে সংবাদ সম্মেলন, মানববন্ধন অথবা এ ধরনের প্রতিবাদী ও সচেতনতামূলক কর্মসূচির মাধ্যমে সংগঠন সরাসরি আপনার পাশে থাকবে (সংগঠনের নীতিমালা ও যাচাই সাপেক্ষে)।",
        },
      ],
    },
    lifetime: {
      title: "আজীবন সদস্য, এক্সিকিউটিভ ও উপদেষ্টা",
      forWhom:
        "যাঁরা তাঁদের সামাজিক অবস্থান, পেশাগত অভিজ্ঞতা, গবেষণা অথবা আর্থিক ও কৌশলগত অবদানের মাধ্যমে সংগঠনকে নেতৃত্ব ও দিকনির্দেশনা দেবেন।",
      apply: "আজীবন সদস্য / উপদেষ্টা হওয়ার জন্য আবেদন করুন",
      details: [
        {
          title: "আবেদন ও মনোনয়ন প্রক্রিয়া",
          body: "আগ্রহীরা সরাসরি এখানে আবেদন (Expression of Interest) করতে পারবেন। পরবর্তীতে আপনার সাথে যোগাযোগ, সামাজিক মানদণ্ড, অবস্থান ও অবদান যাচাই করে কোর কমিটির অনুমোদনের মাধ্যমে সদস্যপদ/উপদেষ্টা পদ চূড়ান্ত করা হবে।",
        },
        {
          title: "স্তরভিত্তিক বিশেষ কার্ড",
          body: "অবদান ও মূল্যায়নের ভিত্তিতে উপদেষ্টাদের জন্য সাধারণ, গোল্ডেন অথবা প্ল্যাটিনাম কার্ড এবং স্থায়ী/আজীবন সদস্যদের জন্য বিশেষ QR-ভেরিফায়েড কার্ড প্রদান করা হবে।",
        },
        {
          title: "ওয়েবসাইটে বিশেষ পরিচিতি",
          body: "কোর কমিটির অনুমোদনের পর আপনার নাম, ছবি, পেশাগত পরিচয় ও অবদান ওয়েবসাইটের বিশেষ প্যানেলে প্রকাশিত হবে।",
        },
        {
          title: "প্রি-অ্যাপ্রুভাল পোস্টিং সুবিধা",
          body: "উপদেষ্টাদের ক্ষেত্রে তাঁদের সিদ্ধান্ত গ্রহণের ক্ষমতা ও গবেষণার যোগ্যতা বিবেচনা করে নির্বাচিত উপদেষ্টাদের ওয়েবসাইটে সরাসরি লেখা প্রকাশের প্রি-অ্যাপ্রুভাল (Pre-approval) সুবিধা দেওয়া হবে।",
        },
        {
          title: "নীতিনির্ধারণ ও মর্যাদা",
          body: "সংগঠনের গুরুত্বপূর্ণ সিদ্ধান্ত, নীতি নির্ধারণ, প্রকল্প পরিকল্পনা এবং বার্ষিক সাধারণ সভায় বিশেষ ভূমিকা ও মর্যাদা লাভ করবেন।",
        },
      ],
    },
  },
};

const en: Compare = {
  title: "What each membership includes",
  intro: "The fees, ID card and rights of the three memberships, side by side.",
  noCard: "No ID card",
  freeNote: "No monthly fee",
  lifetimeNote: "Any amount",
  rows: [
    {
      label: "Main benefit",
      free: "Comments and app notifications",
      general: "Priority support in legal trouble",
      lifetime: "A profile on the website's special panel",
    },
    { label: "ID card", free: "None", general: "QR-verified card", lifetime: "Special QR-verified card" },
    {
      label: "Committees and voting",
      free: "None",
      general: "Can apply to committees; voting once conditions are met",
      lifetime: "A special role in decisions and policy",
    },
    {
      label: "Publishing your writing",
      free: "With approval",
      general: "With approval",
      lifetime: "Directly, for selected advisors",
    },
    {
      label: "Membership starts",
      free: "Right away",
      general: "Once the payment is verified",
      lifetime: "Once the core committee approves",
    },
  ],
  detailsTitle: "In detail",
  plans: {
    free: {
      title: "Online member",
      forWhom: "For people who want to stay connected to the ideals of Aid For Men Foundation and raise awareness at no cost.",
      apply: "Join as an online member",
      details: [
        { title: "Fee", body: "Completely free (no monthly fee)." },
        {
          title: "App and notifications",
          body: "Download the app and get regular notifications about all the foundation's activities and updates.",
        },
        {
          title: "Reading and comments",
          body: "Read every article, report and essay on the website, and comment on them.",
        },
        {
          title: "Submitting writing and research",
          body: "Submit any of your own writing or research; it is published on the website once the admin panel approves it.",
        },
        {
          title: "Limits",
          body: "Online members are not eligible for an official ID card, voting rights or a committee position.",
        },
      ],
    },
    general: {
      title: "Paid member",
      forWhom: "For people who want to be an active part of the foundation through regular contributions, with priority benefits.",
      apply: "Apply as a paid member",
      details: [
        {
          title: "Fee and renewal",
          body: "The set monthly fee applies. (If payment is overdue for 3 months in a row, the membership automatically changes to online member.)",
        },
        {
          title: "QR-verified ID card",
          body: "You get a printable digital ID card. Scanning its QR code shows your live membership and status on the website.",
        },
        {
          title: "App, comments and publishing",
          body: "Along with app notifications and comments, you can publish your writing and research on the website, subject to approval.",
        },
        {
          title: "Committees and voting rights",
          body: "You can apply to join the foundation's committees, and gain voting rights step by step once the set conditions and term are met.",
        },
        {
          title: "Standing by you in court cases and crises",
          body: "If you face legal trouble or a court case, the foundation gives paid members guidance, counselling, coordination with panel lawyers and advocacy support as a priority. Where needed, it also stands with you directly through press conferences, human chains and similar protest and awareness programmes (subject to the foundation's policy and verification).",
        },
      ],
    },
    lifetime: {
      title: "Lifetime member, executive and advisor",
      forWhom:
        "For people who will lead and guide the foundation through their standing in society, professional experience, research, or financial and strategic contributions.",
      apply: "Apply to be a lifetime member / advisor",
      details: [
        {
          title: "Application and nomination",
          body: "You can apply here directly (expression of interest). We then contact you and review your social standing, position and contribution; the membership or advisory role is final once the core committee approves it.",
        },
        {
          title: "Special cards by level",
          body: "Based on contribution and assessment, advisors receive a standard, golden or platinum card, and permanent/lifetime members a special QR-verified card.",
        },
        {
          title: "A special profile on the website",
          body: "Once the core committee approves, your name, photo, profession and contribution appear on the website's special panel.",
        },
        {
          title: "Pre-approved posting",
          body: "Selected advisors, chosen for their judgement and research ability, can publish on the website directly, without waiting for approval.",
        },
        {
          title: "Policy-making and recognition",
          body: "You have a special role and standing in the foundation's important decisions, policy, project planning and annual general meeting.",
        },
      ],
    },
  },
};

export const membershipCompare = { bn, en };
