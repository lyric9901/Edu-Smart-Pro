import { SITE_ENTITY, type SeoFaqItem } from "@/data/seoFaqs";

export default function JsonLd() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_ENTITY.url}/#software`,
        name: "EduSmart Pro - School & Coaching Management App and ERP Software",
        alternateName: ["EduSmart Pro", "Edu Smart Pro", "EduSmart ERP"],
        url: SITE_ENTITY.url,
        operatingSystem: "Web, Android, iOS (PWA)",
        applicationCategory: "EducationalApplication",
        description:
          "EduSmart Pro is a digital school and coaching management ERP platform built for student enrollment, real-time batch attendance, automated fee tracking, digital receipts, homework, and parent updates in India. Features a 7-day free trial, zero hidden charges, cancel anytime subscription, and CSV/Excel import & export.",
        image: SITE_ENTITY.logo,
        screenshot: SITE_ENTITY.screenshot,
        softwareVersion: "2.4.0",
        inLanguage: "en-IN",
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "4.9",
          ratingCount: "128",
          bestRating: "5",
          worstRating: "1",
        },
        offers: [
          {
            "@type": "Offer",
            name: "7-Day Free Trial (Basic Plan)",
            price: "0",
            priceCurrency: "INR",
            description:
              "Full access 7-day free trial on the Basic plan, no credit card required, zero hidden charges, cancel anytime.",
            availability: "https://schema.org/InStock",
            url: `${SITE_ENTITY.url}/register`,
          },
          {
            "@type": "Offer",
            name: "Basic Plan",
            price: "299",
            priceCurrency: "INR",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: "299",
              priceCurrency: "INR",
              unitText: "MONTH",
            },
            description:
              "For up to 40 students. Includes 7-day free trial, student and batch management, smart daily attendance, fee tracking & digital receipts, notice board, timetable, and student/parent PWA.",
            availability: "https://schema.org/InStock",
            url: `${SITE_ENTITY.url}/pricing`,
          },
          {
            "@type": "Offer",
            name: "Growth Plan",
            price: "499",
            priceCurrency: "INR",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: "499",
              priceCurrency: "INR",
              unitText: "MONTH",
            },
            description:
              "For up to 150 students. Includes all Basic features plus 1-click WhatsApp absentee notices, fee reminders, and digital receipts.",
            availability: "https://schema.org/InStock",
            url: `${SITE_ENTITY.url}/pricing`,
          },
          {
            "@type": "Offer",
            name: "Premium Plan",
            price: "2499",
            priceCurrency: "INR",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: "2499",
              priceCurrency: "INR",
              unitText: "MONTH",
            },
            description:
              "For up to 400 students. Includes custom institute branding, personal adaptations, and priority dedicated support.",
            availability: "https://schema.org/InStock",
            url: `${SITE_ENTITY.url}/pricing`,
          },
        ],
        featureList: [
          "Real-time attendance synchronization without page refresh",
          "7 Days Free Trial on Basic Plan",
          "No Hidden Charges & Cancel Subscription Anytime",
          "Easy Data Import and Export (CSV & Excel, Zero Vendor Lock-in)",
          "Multi-branch and multi-batch student management",
          "Smart Attendance System with 1-Click WhatsApp Absentee Alerts",
          "Fee Tracking, Pending Dues & Automated WhatsApp Reminders",
          "Instant Digital Fee Receipts with PDF/Print Support",
          "Digital Notice Board & Instant Institute Broadcasts",
          "Weekly Class Timetable & Day-by-Day Schedule Management",
          "Daily Homework & Assignment Tracker",
          "Dedicated Student & Parent Portal (Web & Android/iOS PWA)",
          "Dark Mode & Low-End Device Performance Optimization",
          "Direct Indian Support via Phone & WhatsApp (+91 7388739691)",
        ],
        author: {
          "@id": `${SITE_ENTITY.url}/#organization`,
        },
        provider: {
          "@id": `${SITE_ENTITY.url}/#organization`,
        },
        creator: {
          "@id": `${SITE_ENTITY.url}/#founder`,
        },
      },
      {
        "@type": ["Organization", "LocalBusiness"],
        "@id": `${SITE_ENTITY.url}/#organization`,
        name: SITE_ENTITY.brandName,
        alternateName: ["EduSmart Pro ERP", "Edu Smart Pro"],
        url: SITE_ENTITY.url,
        logo: SITE_ENTITY.logo,
        image: SITE_ENTITY.logo,
        email: SITE_ENTITY.email,
        telephone: SITE_ENTITY.telephone,
        areaServed: "India",
        priceRange: "₹299 - ₹2499 / month",
        description:
          "EduSmart Pro develops modern School and Coaching Management ERP software tailored for Indian coaching institutes, tuition classes, and schools, operated from Lucknow, Uttar Pradesh.",
        address: {
          "@type": "PostalAddress",
          addressLocality: SITE_ENTITY.address.addressLocality,
          addressRegion: SITE_ENTITY.address.addressRegion,
          postalCode: SITE_ENTITY.address.postalCode,
          addressCountry: SITE_ENTITY.address.addressCountry,
        },
        founder: {
          "@id": `${SITE_ENTITY.url}/#founder`,
        },
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
            ],
            opens: "09:00",
            closes: "19:00",
          },
        ],
        contactPoint: [
          {
            "@type": "ContactPoint",
            telephone: SITE_ENTITY.telephone,
            contactType: "customer support",
            email: SITE_ENTITY.email,
            areaServed: "IN",
            availableLanguage: ["English", "Hindi"],
          },
          {
            "@type": "ContactPoint",
            telephone: SITE_ENTITY.telephone,
            contactType: "technical support",
            email: SITE_ENTITY.supportEmail,
            areaServed: "IN",
            availableLanguage: ["English", "Hindi"],
          },
        ],
        sameAs: [...SITE_ENTITY.sameAs],
      },
      {
        "@type": "Person",
        "@id": `${SITE_ENTITY.url}/#founder`,
        name: SITE_ENTITY.founderName,
        alternateName: [...SITE_ENTITY.founderAlternateNames],
        jobTitle: SITE_ENTITY.founderJobTitle,
        url: SITE_ENTITY.founderSite,
        description:
          "Founder & Developer of EduSmart Pro, building school and coaching management ERP software in Lucknow, Uttar Pradesh, India.",
        email: SITE_ENTITY.email,
        telephone: SITE_ENTITY.telephone,
        address: {
          "@type": "PostalAddress",
          addressLocality: SITE_ENTITY.address.addressLocality,
          addressRegion: SITE_ENTITY.address.addressRegion,
          postalCode: SITE_ENTITY.address.postalCode,
          addressCountry: SITE_ENTITY.address.addressCountry,
        },
        sameAs: [
          SITE_ENTITY.founderSite,
          "https://github.com/lyric9901",
          "https://instagram.com/Not_4_shah",
        ],
        worksFor: {
          "@id": `${SITE_ENTITY.url}/#organization`,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${SITE_ENTITY.url}/#breadcrumbs`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_ENTITY.url,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Pricing",
            item: `${SITE_ENTITY.url}/pricing`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "Register",
            item: `${SITE_ENTITY.url}/register`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: "Contact",
            item: `${SITE_ENTITY.url}/contact`,
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_ENTITY.url}/#website`,
        url: SITE_ENTITY.url,
        name: SITE_ENTITY.brandName,
        description: "School & Coaching Management App and ERP Software in India",
        inLanguage: "en-IN",
        publisher: {
          "@id": `${SITE_ENTITY.url}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_ENTITY.url}/?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function FaqJsonLd({
  faqs,
  pageUrl,
}: {
  faqs: SeoFaqItem[];
  pageUrl: string;
}) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    url: pageUrl,
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
    />
  );
}
