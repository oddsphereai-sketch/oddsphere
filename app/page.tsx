import type { Metadata } from "next";
import { HomePageContent } from "@/app/components/HomePageContent";
import { isHomepageExperienceCandidateEnabled } from "@/lib/config/productExperience";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "OddSphere AI | Sports Prediction & Market Intelligence",
  description:
    "Explore model predictions, compare them with the market, understand Play Grades, inspect matchup research, and review tracked results with OddSphere AI Daily Edge.",
  alternates: { canonical: "/" },
  keywords: [
    "AI sports predictions",
    "sports betting intelligence",
    "MLB predictions",
    "NFL predictions",
    "college football predictions",
    "NBA predictions",
    "college basketball predictions",
    "WNBA predictions",
    "soccer predictions",
    "World Cup predictions",
    "Champions League predictions",
    "NHL predictions",
    "sports prediction models",
    "market movement analysis",
    "sports model dashboard",
  ],
  openGraph: {
    type: "website",
    url: "/",
    title: "OddSphere AI | Sports Prediction & Market Intelligence",
    description:
      "Model predictions, market comparison, Play Grades, matchup research, and tracked results in one Daily Edge dashboard.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "OddSphere AI Daily Edge dashboard preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@OddSphereAI",
    title: "OddSphere AI | Sports Prediction & Market Intelligence",
    description:
      "Explore model predictions, compare them with the market, and understand the reasoning behind each Daily Edge read.",
    images: ["/og-image.png"],
  },
};

export default async function HomePage() {
  return (
    <HomePageContent
      presentation={isHomepageExperienceCandidateEnabled() ? "candidate" : "current"}
    />
  );
}
