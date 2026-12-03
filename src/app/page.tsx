import type { Metadata } from "next";
import LandingClient from "@/components/LandingClient";
import { FaqJsonLd } from "@/context/JsonLd";
import { LANDING_FAQS, SITE_ENTITY } from "@/data/seoFaqs";

export const metadata: Metadata = {
  title:
    "EduSmart Pro - School & Coaching Management ERP Software in India",
  description:
    "All-in-one School & Coaching Management ERP built for Indian institutes. 1-click batch attendance, digital fee receipts, weekly timetables, homework, 7-day free trial, and CSV/Excel import & export.",
  alternates: {
    canonical: SITE_ENTITY.url,
  },
  openGraph: {
    title: "EduSmart Pro - School & Coaching Management ERP Software",
    description:
      "Modern ERP for Indian coaching institutes & schools. 7-day free trial, zero hidden charges, cancel anytime, and real-time parent updates.",
    url: SITE_ENTITY.url,
    siteName: "EduSmart Pro ERP",
    images: [
      {
        url: "/icons/icon-512x512.png",
        width: 512,
        height: 512,
        alt: "EduSmart Pro School and Coaching Management ERP",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "EduSmart Pro | School & Coaching ERP Software India",
    description:
      "7-day free trial, no hidden charges, cancel anytime. Automated WhatsApp fees, attendance, timetables, and receipts.",
    images: ["/icons/icon-512x512.png"],
  },
};

export default function HomePage() {
  return (
    <>
      <LandingClient />
      <FaqJsonLd faqs={LANDING_FAQS} pageUrl={SITE_ENTITY.url} />
    </>
  );
}
