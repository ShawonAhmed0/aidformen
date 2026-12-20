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

/** The made-up member on each sample card (components/members/SampleCard.tsx). */
export type SampleCopy = {
  mark: string;
  labels: {
    memberId: string;
    district: string;
    blood: string;
    validUntil: string;
    joined: string;
    type: string;
    scan: string;
  };
  free: { kind: string; name: string; status: string; joined: string; district: string; type: string; footer: string };
  general: { kind: string; name: string; district: string; blood: string; validUntil: string };
  lifetime: { kind: string; name: string; role: string; district: string; blood: string; validUntil: string };
};

type Compare = {
  title: string;
  intro: string;
  sampleNote: string;
  sample: SampleCopy;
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
  /** Each panel's button, to that membership's own page (/membership/<plan>). */
  seeDetails: string;
  login: string;
  myAccount: string;
  /** /membership/<plan>. */
  detail: {
    back: string;
    switchLabel: string;
    glance: string;
    gets: string;
    how: string;
    ready: string;
    others: string;
  };
  /** How joining goes, in order. Ours, not the foundation's: keep them to what the site does. */
  steps: Record<MemberPlan, { title: string; body: string }[]>;
  freeNote: string;
  lifetimeNote: string;
};

const bn: Compare = {
  title: "কোন সদস্যপদে কী পাবেন",
  intro: "তিন ধরনের সদস্যপদের ফি, পরিচয়পত্র ও অধিকার পাশাপাশি দেখে নিন।",
  sampleNote: "কার্ডগুলো নমুনা: নাম, ছবি ও তথ্য কাল্পনিক।",
  sample: {
    mark: "নমুনা",
    labels: {
      memberId: "সদস্য নম্বর",
      district: "জেলা",
      blood: "রক্তের গ্রুপ",
      validUntil: "মেয়াদ",
      joined: "যোগদান",
      type: "ধরন",
      scan: "স্ক্যান করে যাচাই করুন",
    },
    free: {
      kind: "অনলাইন মেম্বার",
      name: "রিফাত হোসেন",
      status: "অনলাইন অ্যাকাউন্ট · সক্রিয়",
      joined: "১২.১২.২০২৬",
      district: "রাজশাহী",
      type: "শুধু ডিজিটাল",
      footer: "অফিশিয়াল আইডি কার্ড নয় · প্রিন্টের জন্য নয়",
    },
    general: {
      kind: "সাধারণ সদস্য",
      name: "মো. রাশেদুল করিম",
      district: "ঢাকা",
      blood: "O+",
      validUntil: "১৭.১২.২০২৭",
    },
    lifetime: {
      kind: "আজীবন সদস্য",
      name: "ড. মাহবুব রহমান",
      role: "উপদেষ্টা",
      district: "সিলেট",
      blood: "AB+",
      validUntil: "আজীবন",
    },
  },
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
  seeDetails: "বিস্তারিত দেখুন",
  login: "লগইন",
  myAccount: "আমার অ্যাকাউন্ট",
  detail: {
    back: "সব সদস্যপদ",
    switchLabel: "সদস্যপদের ধরন",
    glance: "এক নজরে",
    gets: "আপনি যা পাবেন",
    how: "কীভাবে যুক্ত হবেন",
    ready: "যুক্ত হতে প্রস্তুত?",
    others: "অন্য সদস্যপদগুলোও দেখুন",
  },
  steps: {
    free: [
      { title: "ফরম পূরণ করুন", body: "নাম, মোবাইল নম্বর, ইমেইল, পাসওয়ার্ড আর আপনার একটি ছবি। আর কিছু লাগবে না।" },
      { title: "সঙ্গে সঙ্গে অ্যাকাউন্ট চালু", body: "কোনো ফি বা অপেক্ষা নেই: ফরম জমা দিলেই আপনি অনলাইন মেম্বার।" },
      { title: "যুক্ত থাকুন", body: "সংগঠনের খবর ও হালনাগাদ পান। চাইলে যেকোনো সময় পেইড মেম্বার হতে পারবেন।" },
    ],
    general: [
      { title: "ফরম পূরণ করুন", body: "আপনার তথ্য, ছবি ও পরিচয়ের প্রমাণ (NID, পাসপোর্ট বা জন্ম নিবন্ধন) দিন।" },
      {
        title: "ফি পাঠান",
        body: "বাংলা QR স্ক্যান করে যেকোনো ব্যাংক, bKash বা Nagad অ্যাপ থেকে ফি পাঠান, তারপর TrxID ও রসিদ দিন।",
      },
      {
        title: "যাচাইয়ের পর কার্ড",
        body: "পেমেন্ট মিলিয়ে দেখার পর সদস্য নম্বর পাবেন, আর QR আইডি কার্ড ডাউনলোড ও প্রিন্ট করতে পারবেন।",
      },
    ],
    lifetime: [
      { title: "আবেদন করুন", body: "ফরম পূরণ করে আপনার পরিচয় দিন এবং যেকোনো পরিমাণের অনুদান পাঠান।" },
      {
        title: "কোর কমিটির যাচাই",
        body: "আমরা আপনার সাথে যোগাযোগ করব; সামাজিক অবস্থান ও অবদান যাচাই করে কোর কমিটি সিদ্ধান্ত নেবে।",
      },
      { title: "সোনালি কার্ড ও মর্যাদা", body: "অনুমোদনের পর সদস্য নম্বর ও আজীবন সদস্যের সোনালি QR কার্ড পাবেন।" },
    ],
  },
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
  sampleNote: "These are sample cards: the names, photos and details are made up.",
  sample: {
    mark: "SAMPLE",
    labels: {
      memberId: "Member ID",
      district: "District",
      blood: "Blood group",
      validUntil: "Valid until",
      joined: "Joined",
      type: "Type",
      scan: "Scan to verify",
    },
    free: {
      kind: "Online member",
      name: "Rifat Hossain",
      status: "Online account · active",
      joined: "12.12.2026",
      district: "Rajshahi",
      type: "Digital only",
      footer: "Not an official ID card · not for printing",
    },
    general: {
      kind: "General member",
      name: "Md. Rashedul Karim",
      district: "Dhaka",
      blood: "O+",
      validUntil: "17.12.2027",
    },
    lifetime: {
      kind: "Lifetime member",
      name: "Dr. Mahbub Rahman",
      role: "Advisor",
      district: "Sylhet",
      blood: "AB+",
      validUntil: "Lifetime",
    },
  },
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
  seeDetails: "See details",
  login: "Log in",
  myAccount: "My account",
  detail: {
    back: "All memberships",
    switchLabel: "Membership type",
    glance: "At a glance",
    gets: "What you get",
    how: "How to join",
    ready: "Ready to join?",
    others: "See the other memberships",
  },
  steps: {
    free: [
      { title: "Fill in the form", body: "Your name, mobile number, email, a password and a photo of you. Nothing else." },
      { title: "Your account opens at once", body: "No fee and no waiting: send the form and you are an online member." },
      { title: "Stay involved", body: "Get the foundation's news and updates. You can become a paid member at any time." },
    ],
    general: [
      { title: "Fill in the form", body: "Your details, a photo and proof of identity (NID, passport or birth certificate)." },
      {
        title: "Send the fee",
        body: "Scan the Bangla QR with any bank, bKash or Nagad app to pay, then give the TrxID and the receipt.",
      },
      {
        title: "Your card once checked",
        body: "Once the payment is checked you get a member ID, and can download and print your QR ID card.",
      },
    ],
    lifetime: [
      { title: "Apply", body: "Fill in the form and send a donation of any amount." },
      {
        title: "Core committee review",
        body: "We will contact you; the core committee looks at your standing and contribution, then decides.",
      },
      { title: "Gold card and standing", body: "Once approved you get a member ID and the lifetime member's gold QR card." },
    ],
  },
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
