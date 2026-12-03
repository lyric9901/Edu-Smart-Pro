import type { Metadata } from "next";
import PricingClient from "@/components/PricingClient";
import { FaqJsonLd } from "@/context/JsonLd";
import { PRICING_FAQS, SITE_ENTITY } from "@/data/seoFaqs";

export const metadata: Metadata = {
  title: "Pricing Plans (From ₹299/mo)",
  description:
    "Transparent INR pricing for EduSmart Pro School & Coaching ERP: 7-day free trial, Basic ₹299/month, Growth ₹499/month, and Premium ₹2,499/month. Zero hidden charges, cancel anytime.",
  alternates: {
    canonical: `${SITE_ENTITY.url}/pricing`,
  },
  openGraph: {
    title: "EduSmart Pro Pricing Plans | Coaching & School ERP Software",
    description:
      "Monthly coaching and school ERP plans starting at ₹299/month with a 7-day free trial and easy CSV/Excel import & export.",
    url: `${SITE_ENTITY.url}/pricing`,
    siteName: "EduSmart Pro ERP",
    images: [
      {
        url: "/icons/icon-512x512.png",
        width: 512,
        height: 512,
        alt: "EduSmart Pro Pricing Plans",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "EduSmart Pro Pricing | Starting at ₹299/month",
    description:
      "Compare Basic (₹299/mo), Growth (₹499/mo), and Premium (₹2,499/mo) school and coaching ERP plans.",
    images: ["/icons/icon-512x512.png"],
  },
};

export default function PricingPage() {
  return (
    <>
      <PricingClient />
      <FaqJsonLd faqs={PRICING_FAQS} pageUrl={`${SITE_ENTITY.url}/pricing`} />
    </>
  );
}
