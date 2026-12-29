"use client";
import { useState, useEffect, useSyncExternalStore } from "react";
import {
  ChartColumn,
  LayoutDashboard,
  Inbox,
  Settings,
  Layers,
  PanelLeft,
  RefreshCw,
  Upload,
  CloudDownload,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

import { useReviewSync } from "./use-review-sync";
import { loadWorkspaceConfig, saveWorkspaceConfig } from "./workspace-storage";
import { useWorkspace } from "./use-workspace";
import { PlayStoreConfig } from "@/types/play-store";
import { ReviewInbox } from "@/features/reviews/review-inbox";

import {
  matchesReviewView,
  type ReviewView,
} from "@/features/reviews/review-queries";
const WorkspaceSettings = dynamic(
  () =>
    import("@/features/settings/workspace-settings").then(
      (m) => m.WorkspaceSettings,
    ),
  { loading: Loading },
);
const ReleasePanel = dynamic(
  () => import("@/features/releases/release-panel").then((m) => m.ReleasePanel),
  { loading: Loading },
);
const ReviewInsights = dynamic(
  () =>
    import("@/features/analytics/review-insights").then(
      (m) => m.ReviewInsights,
    ),
  { loading: Loading },
);
const NAVIGATION = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "reviews", label: "Reviews", icon: Inbox },
  { id: "analytics", label: "Analytics", icon: ChartColumn },
  { id: "releases", label: "Release notes", icon: Layers },
  { id: "settings", label: "Settings", icon: Settings },
] as const;
type Section = (typeof NAVIGATION)[number]["id"];
function Loading() {
  return (
    <div role="status" className="deskLoading">
      Opening Review Desk…
    </div>
  );
}
const subscribe = () => () => {};
export function ReviewConsole() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return ready ? <ConsoleApp /> : <Loading />;
}
function ConsoleApp() {
  const [config, setConfig] = useState(loadWorkspaceConfig);
  const [activeSection, setActiveSection] = useState<Section>("reviews");
  const [toast, showToast] = useState("");
  function saveConfig(values: Partial<PlayStoreConfig>) {
    try {
      const next = saveWorkspaceConfig(config, values, (message) =>
        window.confirm(message),
      );
      setConfig(next);
      showToast("Settings saved");
      return true;
    } catch {
      showToast("Storage full. Settings could not be saved.");
      return false;
    }
  }
  return (
    <Workspace
      key={config.packageName}
      {...{
        config,
        activeSection,
        setActiveSection,
        toast,
        showToast,
        saveConfig,
      }}
    />
  );
}
function Workspace({
  config,
  activeSection,
  setActiveSection,
  toast,
  showToast,
  saveConfig,
}: {
  config: PlayStoreConfig;
  activeSection: Section;
  setActiveSection: (activeSection: Section) => void;
  toast: string;
  showToast: (s: string) => void;
  saveConfig: (v: Partial<PlayStoreConfig>) => boolean;
}) {
  const { reviews, notes, setNotes, mergeReviews, updateReview, sync, error } =
    useWorkspace(config.packageName);
  const [collapsed, setCollapsed] = useState(false);
  const [view, setView] = useState<ReviewView>("All");
  const [inboxRevision, setInboxRevision] = useState(0);
  const actions = useReviewSync({
    config,
    mergeReviews,
    mergeReleaseNotes: (incoming) =>
      setNotes((old) => [
        ...old,
        ...incoming.filter(
          (n) =>
            !old.some((o) => o.id === n.id || o.versionCode === n.versionCode),
        ),
      ]),
    openSettings: () => setActiveSection("settings"),
    showToast,
  });
  const { handleFetchLiveReviews, handleFetchLivePatchNotes } = actions;
  useEffect(() => {
    if (config.packageName && config.serviceAccountJson) {
      void handleFetchLiveReviews();
      void handleFetchLivePatchNotes();
    }
    // Fetch once per package or credential change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.packageName, config.serviceAccountJson]);
  const openReviewView = (filter: ReviewView) => {
    setView(filter);
    setInboxRevision((n) => n + 1);
    setActiveSection("reviews");
  };
  const canSync =
    activeSection === "overview" ||
    activeSection === "reviews" ||
    activeSection === "analytics";
  const pending = reviews.filter((review) =>
    matchesReviewView(review, "Unanswered"),
  ).length;
  return (
    <div className={"desk " + (collapsed ? "mini" : "")}>
      <aside>
        <Link href="/" aria-label="Review Desk home" className="brand">
          <Image
            src="/review-desk.svg"
            width={30}
            height={30}
            alt=""
            unoptimized
          />
          <strong>Review Desk</strong>
        </Link>
        <nav>
          {NAVIGATION.map(({ label, id, icon: Icon }) => {
            return (
              <button
                key={label}
                title={label}
                aria-current={activeSection === id ? "page" : undefined}
                onClick={() => setActiveSection(id)}
              >
                <Icon />
                <span>{label}</span>
                {id === "reviews" && pending > 0 && <small>{pending}</small>}
              </button>
            );
          })}
        </nav>
        <button
          className="collapseNav"
          onClick={() => setCollapsed(!collapsed)}
          aria-label="Toggle sidebar"
        >
          <PanelLeft />
          <span>Collapse</span>
        </button>
      </aside>
      <main>
        <header>
          <div>
            <small>{config.packageName || "Google Play"}</small>
            <h1>
              {
                NAVIGATION.find((section) => section.id === activeSection)
                  ?.label
              }
            </h1>
          </div>
          <div className="row">
            {canSync && (
              <>
                <label className="control">
                  <Upload /> Import CSV
                  <input
                    className="sr-only"
                    type="file"
                    accept=".csv"
                    onChange={actions.handleCsvFileUpload}
                  />
                </label>
                <button
                  className="control"
                  disabled={actions.isFetchingBucket}
                  onClick={actions.handleFetchBucketReviews}
                >
                  <CloudDownload />
                  {actions.isFetchingBucket ? "Syncing…" : "Cloud sync"}
                </button>
                <button
                  className="control primaryAction"
                  disabled={actions.isFetchingLive}
                  onClick={() =>
                    config.packageName
                      ? handleFetchLiveReviews()
                      : setActiveSection("settings")
                  }
                >
                  <RefreshCw />
                  {actions.isFetchingLive ? "Syncing…" : "Sync reviews"}
                </button>
              </>
            )}
            <ThemeToggle />
          </div>
        </header>
        {error && (
          <p role="alert">
            Browser storage full. Changes are only in memory. Export before
            leaving.
          </p>
        )}
        {actions.syncStatus && <p role="status">{actions.syncStatus}</p>}
        {canSync && (
          <div className="sources">
            {Object.entries(sync).map(([source, date]) => (
              <small key={source}>
                {source} ·{" "}
                {new Date(date).toLocaleString("en-US", {
                  timeZone: "UTC",
                  timeZoneName: "short",
                })}
              </small>
            ))}
          </div>
        )}
        {activeSection === "reviews" && !reviews.length && (
          <section className="welcome panel">
            <Inbox size={38} />
            <h2>Bring your reviews into one inbox</h2>
            <p>
              Connect Google Play for recent reviews or import a CSV report for
              historical feedback.
            </p>
            <button
              className="control primaryAction"
              onClick={() => setActiveSection("settings")}
            >
              Set up integrations
            </button>
          </section>
        )}
        <div hidden={activeSection !== "reviews" || !reviews.length}>
          <ReviewInbox
            key={inboxRevision}
            {...{ config, reviews, updateReview, view, setView, showToast }}
            notes={notes.filter((n) => !n.excluded)}
          />
        </div>
        {(activeSection === "overview" || activeSection === "analytics") && (
          <ReviewInsights
            {...{ reviews, config, openReviewView }}
            analytics={activeSection === "analytics"}
          />
        )}
        {activeSection === "releases" && (
          <ReleasePanel
            notes={notes}
            setNotes={setNotes}
            fetchNotes={handleFetchLivePatchNotes}
            isFetching={actions.isFetchingPatchNotes}
          />
        )}
        {activeSection === "settings" && (
          <>
            <WorkspaceSettings config={config} onUpdateConfig={saveConfig} />
          </>
        )}
      </main>
      {toast && (
        <div role="status" className="notice">
          {toast}
          <button aria-label="Dismiss message" onClick={() => showToast("")}>
            <X />
          </button>
        </div>
      )}
    </div>
  );
}
