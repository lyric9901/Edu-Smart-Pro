export interface SeoFaqItem {
  q: string;
  a: string;
}

export const SITE_ENTITY = {
  brandName: "EduSmart Pro",
  url: "https://edusmartpro.in",
  logo: "https://edusmartpro.in/icons/icon-512x512.png",
  screenshot: "https://edusmartpro.in/screenshots/admin-dashboard.png",
  founderName: "Shahnawaz Ali",
  founderLegalName: "SHAHNAWAZ ALI",
  founderAlternateNames: ["Shah Nawaz Ali", "Shah", "SHAHNAWAZ ALI"],
  founderJobTitle: "Founder & Developer",
  founderSite: "https://shahx.me",
  email: "shahnawaz.23120@gmail.com",
  supportEmail: "support@edusmartpro.in",
  telephone: "+91-73887-39691",
  telephoneDisplay: "+91 7388739691",
  telephoneRaw: "7388739691",
  address: {
    streetAddress: "Lucknow",
    addressLocality: "Lucknow",
    addressRegion: "Uttar Pradesh",
    postalCode: "226012",
    addressCountry: "IN",
  },
  sameAs: [
    "https://edusmartpro.in",
    "https://shahx.me",
    "https://github.com/lyric9901",
    "https://instagram.com/Not_4_shah",
  ],
} as const;

export const LANDING_FAQS: SeoFaqItem[] = [
  {
    q: "What makes EduSmart Pro better than traditional Coaching & School ERP software?",
    a: "EduSmart Pro gives Indian coaching institutes and schools student management, 1-click batch attendance, digital fee receipts, homework, timetables, and notices without annual lock-in contracts. Plans start at ₹299/month with a 7-day free trial, zero hidden setup charges, and instant CSV/Excel import and export.",
  },
  {
    q: "How do real-time attendance alerts and fee receipts work for parents?",
    a: "When teachers mark batch attendance or record a fee payment, the student and parent portal updates immediately over real-time cloud sync with no page refresh. Institutes on Growth and Premium plans can also send 1-click WhatsApp absentee alerts, fee reminders, and digital PDF receipts.",
  },
  {
    q: "Does EduSmart Pro support multiple branches and batches?",
    a: "Yes. Institute administrators can create multiple branches under a single institution code and organize unlimited batches with separate student rosters, schedules, class timings, and exam analytics. Parents with multiple children can also link and switch between student profiles from one portal.",
  },
  {
    q: "How does the 7-day free trial and CSV/Excel data migration work?",
    a: "The Basic plan includes a full-access 7-day free trial with no credit card required and one-click cancellation anytime. You retain 100% data ownership and can bulk-import existing student lists from Excel or CSV or export attendance and fee reports whenever needed.",
  },
  {
    q: "How much does EduSmart Pro cost in INR and how do I reach support in Lucknow?",
    a: "Monthly subscriptions start at ₹299/month (Basic, up to 40 students), ₹499/month (Growth, up to 150 students), and ₹2,499/month (Premium, up to 400 students). Direct support operates from Lucknow, Uttar Pradesh (226012) via phone or WhatsApp at +91 7388739691 and email at shahnawaz.23120@gmail.com or support@edusmartpro.in.",
  },
];

export const PRICING_FAQS: SeoFaqItem[] = [
  {
    q: "Which EduSmart Pro plan is best for a small coaching center or home tutor?",
    a: "The Basic plan at ₹299/month (normally ₹499/month) supports up to 40 students and includes a full 7-day free trial with no card required. It covers batch management, daily attendance, fee tracking with digital receipts, timetables, homework, CSV/Excel import-export, and the student PWA.",
  },
  {
    q: "What extra features do the Growth (₹499/mo) and Premium (₹2,499/mo) plans include?",
    a: "Growth supports up to 150 students and adds 1-click WhatsApp absentee notices, fee reminders, and digital receipt sharing on top of all Basic ERP tools. Premium supports up to 400 students across multi-batch academies with custom institute branding, personal adaptations, and dedicated priority support.",
  },
  {
    q: "Are there any setup fees, hidden charges, or long-term lock-in contracts?",
    a: "No. Every EduSmart Pro subscription is billed transparently in INR on a monthly basis with zero setup fees or hidden charges. You can cancel anytime with one click and export your entire student, attendance, and fee dataset to CSV or Excel.",
  },
  {
    q: "Can your team help migrate our existing student and fee records?",
    a: "Yes. EduSmart Pro supports instant CSV and Excel bulk import for student directories, batches, and records, with zero downtime. Our Lucknow-based support team also provides free 1-on-1 migration assistance via WhatsApp or phone at +91 7388739691 and email at shahnawaz.23120@gmail.com (Mon–Sat, 9:00 AM–7:00 PM IST).",
  },
];
