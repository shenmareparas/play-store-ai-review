# Google Play Store AI Review & Direct Reply Manager

A Next.js application that fetches real live Google Play Store user reviews via the official Google Play Developer API (`googleapis`), displays full environment metadata (Device Name, OS Version, App Build Code, Language), incorporates app release patch notes into AI prompt context, dynamically discovers live Google Gemini models, generates AI developer responses with exact model badges, and pushes approved replies directly back to Google Play Console.

![Next.js](https://img.shields.io/badge/Next.js-16+-black?style=flat-square&logo=next.js) ![Bun](https://img.shields.io/badge/Bun-v1.3+-amber?style=flat-square&logo=bun) ![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-sky?style=flat-square&logo=tailwindcss) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-Base%20UI-slate?style=flat-square) ![Gemini](https://img.shields.io/badge/Gemini_AI-Dynamic_Models-purple?style=flat-square&logo=google) ![Google Play](https://img.shields.io/badge/Google_Play_Developer_API-v3-green?style=flat-square&logo=googleplay)

---

## 🌟 Key Features

- 📥 **Live Google Play Review Fetching**:
  - Connects directly to the official Google Play Developer API (`androidpublisher_v3`) using Service Account credentials.
  - Automatic on-load fetching and full page token pagination loading up to 500 live reviews.
- 🌐 **Zero-Cost Review Translation**:
  - Automatically extracts Google Play's native free English auto-translations or uses free Google Translate fallback (`client=gtx`) at zero cost.
  - Displays human-readable language badges (e.g., Spanish, Hindi, French, German) via `languageUtils.ts`.
- 📜 **Live Release Patch Notes Manager**:
  - Fetches real release notes and whatsnew changelogs directly from Google Play Console tracks (`/api/fetch-patchnotes`).
  - Saves fetched release notes across browser sessions via `localStorage`.
- 📱 **Device & Version Context Awareness**:
  - Displays user environment details (Device manufacturer, model, Android SDK level, App version code/name, Language).
- 🔍 **Advanced Search & Filter Bar**:
  - **Live Search**: Instant text search by reviewer name, review content, or device model.
  - **Sorting**: Sort by *Newest*, *Oldest*, *Lowest Rating*, or *Highest Rating*.
  - **App Version Filter**: Dynamically populates and filters by app release versions.
  - **Rating & Status Filter**: Filter by 1–5 stars and *Pending* vs *Pushed*.
- 📡 **Dynamic Gemini Model Discovery**:
  - Click **Fetch Available Models** in Settings to query active Gemini models directly from Google AI Studio (`/api/list-models`).
  - Displays exact model badges (`gemini-2.0-flash`, `gemini-1.5-flash`, etc.) on each AI response card.
- 🤖 **Gemini AI Developer Reply Engine**:
  - Strict reply guardrails: Omits version numbers, build numbers, device model names, and OS versions for clean developer responses.
  - Smart contextual fallback engine when no Gemini key is provided.
- 🚀 **Direct Push to Google Play Console**:
  - One-click approval and direct API push back to Google Play Store Console via `androidpublisher.reviews.reply`.
- 🌗 **System Default Theme Switcher**:
  - Built-in Dark, Light, and System mode with `next-themes`.

---

## 🚀 Quick Start

### Prerequisites
- [Bun](https://bun.sh) (v1.0+) installed on your machine.

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/user/play-store-ai-review.git
   cd play-store-ai-review
   ```

2. Install dependencies with Bun:
   ```bash
   bun install
   ```

3. Configure Environment Variables (Optional):
   Create a `.env.local` file:
   ```env
   GEMINI_API_KEY="your_google_gemini_api_key_here"
   GOOGLE_PLAY_SERVICE_ACCOUNT_JSON='{"type": "service_account", ...}'
   ```

4. Run the development server:
   ```bash
   bun dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 How to Get Credentials

1. **Google Play Service Account JSON**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/) and enable **Google Play Android Developer API**.
   - Create a **Service Account** under *APIs & Services > Credentials*, generate a **JSON key**, and download it.
   - Invite the Service Account email to your [Google Play Console](https://play.google.com/console) under *Users & permissions* with **Reply to reviews** permission.
   - Paste the JSON into the **Settings** tab in the app or `.env.local`.

2. **Gemini API Key**:
   - Get your API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
   - Enter it into the **Settings** tab and click **Fetch Available Models**.

3. **Export & Import Older Historical Reviews (CSV)**:
   - Go to [Google Play Console](https://play.google.com/console) > **Download reports** > **Reviews** (or **Quality** > **Reviews** > **Export CSV**).
   - Download your monthly or annual review report.
   - Click **Import CSV** in the app's Reviews tab to load all historical reviews along with their official `Review ID`s for AI reply generation and pushing!

---

## 🛠️ Project Architecture

```
src/
├── app/
│   ├── api/
│   │   ├── fetch-patchnotes/route.ts # Live Google Play Console release notes API
│   │   ├── fetch-reviews/route.ts    # Live Play Store review list & zero-cost translation API
│   │   ├── generate-reply/route.ts   # Dynamic Gemini AI reply generator
│   │   ├── list-apps/route.ts        # App package discovery API
│   │   ├── list-models/route.ts      # Dynamic Gemini models discovery API
│   │   └── push-reply/route.ts       # Direct Play Console reply push API
│   ├── globals.css                   # Tailwind CSS v4 & theme variables
│   ├── layout.tsx                    # Root layout with fonts & ThemeProvider
│   └── page.tsx                      # Dashboard, live review feed & filters
├── components/
│   ├── ui/                           # shadcn/ui components (card, button, select...)
│   ├── MetadataCard.tsx              # User device & version metadata badges
│   ├── PatchNotesManager.tsx         # App release patch notes editor & live fetcher
│   ├── ReviewCard.tsx                # Review item, translation display, AI reply with exact model badge & push actions
│   ├── SettingsTab.tsx               # Credentials manager, auto-detect apps, fetch live models & setup guide
│   ├── ThemeToggle.tsx               # Dark/Light theme switcher
│   └── theme-provider.tsx            # Theme provider wrapper
├── data/
│   └── mockData.ts                   # Pure state initializers (empty default arrays)
├── lib/
│   └── languageUtils.ts              # ISO 639-1 language code formatting helper
└── types/
    └── playstore.ts                  # TypeScript interfaces
```
