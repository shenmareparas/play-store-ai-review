import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesColumn,
  Check,
  Inbox,
  Layers,
  MessageSquareText,
  Send,
  Sparkles,
} from "lucide-react";
import { site, title, description } from "@/lib/site";
import "./home.css";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  metadataBase: site ? new URL(site) : undefined,
  title,
  description,
  alternates: site ? { canonical: "/" } : undefined,
  openGraph: {
    type: "website",
    siteName: "Review Desk",
    title,
    description,
    url: site,
    images: site ? ["/social.png"] : undefined,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: site ? ["/social.png"] : undefined,
  },
};
const features = [
  [
    Inbox,
    "One review inbox",
    "Sync recent Google Play reviews or bring in historical CSV reports. Filter by star rating, language, app version and reply status.",
  ],
  [
    MessageSquareText,
    "Replies in context",
    "Give Gemini your release notes and a few words of direction. Rewrite a draft, edit it yourself and approve each public response.",
  ],
  [
    ChartNoAxesColumn,
    "Feedback by release",
    "Compare ratings across versions and devices. Explore recurring complaints with optional AI summaries or export the data as CSV.",
  ],
] as const;
const questions = [
  [
    "Can I try it without connecting Google Play?",
    "Yes. Open the console and import a Play Console review CSV. You can explore ratings and write drafts without connecting to Google Play.",
  ],
  [
    "Does AI post replies automatically?",
    "No. Gemini can draft several replies at once. You review each reply and confirm before it goes public. Publishing requires Google Play permissions and an official review ID.",
  ],
  [
    "Where is my data stored?",
    "Reviews, drafts and release notes are saved in this browser by app package. Requests use the app server and relevant Google services. Use a trusted private deployment and server credentials for live work.",
  ],
  [
    "What do I need for AI replies?",
    "Configure a Gemini API key in your deployment or in Settings. You can also write replies manually. Google API usage limits and charges may apply.",
  ],
];
function Brand() {
  return (
    <Link className="wordmark" href="/">
      <Image src="/review-desk.svg" alt="" width={38} height={38} unoptimized />
      Review Desk
    </Link>
  );
}
function Launch() {
  return (
    <Link className="launch" href="/console" prefetch={false}>
      Open console <ArrowRight size={17} />
    </Link>
  );
}
function Example() {
  return (
    <figure aria-label="Example review and draft reply" className="example">
      <div className="sampletop">
        <span>
          <Inbox size={18} />
          Review inbox
        </span>
        <small>Example</small>
      </div>
      <div className="reviewpaper">
        <div className="person">
          <b>M</b>
          <div>
            <strong>Maya Patel</strong>
            <div aria-label="Four out of five stars" className="rating">
              ★★★★<span>★</span>
            </div>
          </div>
          <small>v2.4.0</small>
        </div>
        <p>
          The new map is so much easier to use! Can I save a route for offline
          hikes?
        </p>
      </div>
      <div className="replypaper">
        <strong>
          <Sparkles size={16} /> Suggested reply
        </strong>
        <p>
          Thanks, Maya! Tap the bookmark on a route, then choose Download.
          You’ll find it under Saved even when you’re offline.
        </p>
        <div>
          <small>
            <Check size={15} /> Draft saved
          </small>
          <span>
            <Send size={14} /> Review reply
          </span>
        </div>
      </div>
    </figure>
  );
}
export default function Home() {
  return (
    <div className="landing">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Review Desk",
            url: site,
            description,
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            featureList: features.map((f) => f[1]),
          }).replace(/</g, "\\u003c"),
        }}
      />
      <header>
        <Brand />
        <nav>
          <a href="#workflow">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="headerActions">
          <ThemeToggle />
          <Launch />
        </div>
      </header>
      <main>
        <section className="intro">
          <div className="pitch">
            <div className="eyebrow">
              <span /> For Android app teams
            </div>
            <h1>
              Google Play reviews.
              <br />
              <em>Thoughtful replies.</em>
            </h1>
            <p>
              Find the reviews that need you, draft a response with Gemini and
              publish it to Google Play. You have the final say on every reply.
            </p>
            <div className="actions">
              <Launch />
              <a href="#workflow">
                How it works <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
          <div className="stage">
            <Example />
          </div>
        </section>
        <section id="workflow">
          <div className="eyebrow">How it works</div>
          <h2>From first rating to final reply.</h2>
          <div className="steps">
            {features.map(([Icon, label, body]) => (
              <article key={label}>
                <Icon size={25} />
                <h3>{label}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="start">
          <div>
            <Layers />
            <h2>Start with a single CSV.</h2>
            <p>
              Import a review report from Play Console. Connect your app when
              you’re ready to sync and publish.
            </p>
          </div>
          <Launch />
        </section>
        <section id="faq">
          <h2>Common questions</h2>
          <div>
            {questions.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <Brand />
        <span>Independent software for Android developers.</span>
        <a href="#workflow">How it works ↑</a>
      </footer>
    </div>
  );
}
