import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Register Institute (7-Day Free Trial)",
  description:
    "Register your school or coaching institute on EduSmart Pro and start a full-access 7-day free trial with multi-branch support and zero hidden charges.",
  alternates: {
    canonical: "https://edusmartpro.in/register",
  },
  openGraph: {
    title: "Register Institute (7-Day Free Trial) | EduSmart Pro ERP",
    description:
      "Set up your institute ERP in minutes with a 7-day free trial, no credit card required, and instant CSV/Excel student import.",
    url: "https://edusmartpro.in/register",
    siteName: "EduSmart Pro ERP",
    images: [
      {
        url: "/icons/icon-512x512.png",
        width: 512,
        height: 512,
        alt: "Register on EduSmart Pro ERP",
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Start 7-Day Free Trial | EduSmart Pro ERP",
    description:
      "Create your school or coaching institute account on EduSmart Pro with zero upfront cost.",
    images: ["/icons/icon-512x512.png"],
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
