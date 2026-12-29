const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const site =
  process.env.SITE_URL || (host ? "https://" + host : undefined);
export const title = "Review Desk — Google Play review management & AI replies";
export const description =
  "Manage Google Play reviews, spot recurring Android app issues and draft replies with Gemini. Review every response before publishing to Google Play.";
