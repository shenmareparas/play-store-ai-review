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
import { ThemeToggle } from "@/components/ThemeToggle";

import { usePlayStoreActions } from "@/hooks/usePlayStoreActions";
import { initialConfig, useWorkspace } from "@/hooks/useWorkspace";
import {
  PlayStoreConfig,
  PLAYSTORE_STORAGE_KEYS as K,
} from "@/types/playstore";
import { ReviewInbox } from "@/components/ReviewInbox";

import "./workspace.css";
const SettingsTab = dynamic(
  () => import("@/components/SettingsTab").then((m) => m.SettingsTab),
  { loading: Loading },
);
const PatchNotesManager = dynamic(
  () =>
    import("@/components/PatchNotesManager").then((m) => m.PatchNotesManager),
  { loading: Loading },
);
const Insights = dynamic(
  () => import("@/components/Insights").then((m) => m.Insights),
  { loading: Loading },
);
const tabs = ["Overview", "Reviews", "Analytics", "Release notes", "Settings"];
const icons = [LayoutDashboard, Inbox, ChartColumn, Layers, Settings];
function Loading() {
  return (
    <div role="status" className="deskLoading">
      Opening Review Desk…
    </div>
  );
}
const subscribe = () => () => {};
export default function Home() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return ready ? <ConsoleApp /> : <Loading />;
}
function ConsoleApp() {
  const [config, setConfig] = useState(initialConfig);
  const [tab, go] = useState(1);
  const [toast, showToast] = useState("");
  function save(values: Partial<PlayStoreConfig>) {
    const next = { ...config, ...values };
    try {
      next.packageName = next.packageName.trim();
      if (
        !config.packageName &&
        next.packageName &&
        !localStorage.getItem("reviews:v2:" + next.packageName)
      ) {
        const rows = localStorage.getItem("reviews:v2:");
        if (
          rows &&
          rows !== "[]" &&
          confirm(
            "Copy these unassigned reviews to " +
              next.packageName +
              "? Only continue if they belong to this app.",
          )
        ) {
          localStorage.setItem("reviews:v2:" + next.packageName, rows);
        }
      }
      localStorage.setItem(K.CONFIG, JSON.stringify(next));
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
      {...{ config, tab, go, toast, showToast, save }}
    />
  );
}
function Workspace({
  config,
  tab,
  go,
  toast,
  showToast,
  save,
}: {
  config: PlayStoreConfig;
  tab: number;
  go: (tab: number) => void;
  toast: string;
  showToast: (s: string) => void;
  save: (v: Partial<PlayStoreConfig>) => boolean;
}) {
  const { reviews, notes, setNotes, mergeReviews, change, sync, error } =
    useWorkspace(config.packageName);
  const [small, toggle] = useState(false);
  const [view, setView] = useState("All");
  const [query, search] = useState("");
  const [compare, compareWith] = useState<string[]>([]);
  const [revision, reset] = useState(0);
  const actions = usePlayStoreActions({
    config,
    mergeReviews,
    updateAndSavePatchNotes: (incoming) =>
      setNotes((old) => [
        ...old,
        ...incoming.filter(
          (n) =>
            !old.some((o) => o.id === n.id || o.versionCode === n.versionCode),
        ),
      ]),
    setActiveTab: () => go(4),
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
  const open = (filter: string) => {
    setView(filter);
    reset((n) => n + 1);
    go(1);
  };
  const pending = reviews.filter(
    (r) => r.status === "PENDING" || r.status === "APPROVED",
  ).length;
  return (
    <div className={"desk " + (small ? "mini" : "")}>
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
          {tabs.map((label, i) => {
            const Icon = icons[i];
            return (
              <button
                key={label}
                title={label}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => go(i)}
              >
                <Icon />
                <span>{label}</span>
                {i === 1 && pending > 0 && <small>{pending}</small>}
              </button>
            );
          })}
        </nav>
        <button
          className="collapseNav"
          onClick={() => toggle(!small)}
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
            <h1>{tabs[tab]}</h1>
          </div>
          <div className="row">
            {tab < 3 && (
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
                    config.packageName ? handleFetchLiveReviews() : go(4)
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
        {tab < 3 && (
          <div className="sources">
            {Object.entries(sync).map(([source, date]) => (
              <small key={source}>
                {source} · {new Date(date).toLocaleString()}
              </small>
            ))}
          </div>
        )}
        {tab === 1 && !reviews.length && (
          <section className="welcome panel">
            <Inbox size={38} />
            <h2>Bring your reviews into one inbox</h2>
            <p>
              Connect Google Play for recent reviews or import a CSV report for
              historical feedback.
            </p>
            <button className="control primaryAction" onClick={() => go(4)}>
              Set up integrations
            </button>
          </section>
        )}
        <div hidden={tab !== 1 || !reviews.length}>
          <ReviewInbox
            key={revision}
            {...{ config, reviews, change, view, setView, showToast }}
            notes={notes.filter((n) => !n.excluded)}
          />
        </div>
        {(tab === 0 || tab === 2) && (
          <Insights {...{ reviews, config, open }} analytics={tab === 2} />
        )}
        {tab === 3 && (
          <>
            <input
              className="control mb-4"
              placeholder="Search releases"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {notes.length >= 2 && (
              <div className="row mb-4">
                Compare versions
                {[0, 1].map((i) => (
                  <select
                    className="control"
                    aria-label={"Version " + (i + 1)}
                    key={i}
                    value={compare[i] || ""}
                    onChange={(e) => {
                      const next = [...compare];
                      next[i] = e.target.value;
                      compareWith(next);
                    }}
                  >
                    <option value="">Choose release</option>
                    {notes.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.versionName} ({n.versionCode})
                      </option>
                    ))}
                  </select>
                ))}
                <button onClick={() => compareWith([])}>Clear</button>
              </div>
            )}
            <PatchNotesManager
              patchNotes={notes.filter((n) =>
                compare.filter(Boolean).length
                  ? compare.includes(n.id)
                  : JSON.stringify(n)
                      .toLowerCase()
                      .includes(query.toLowerCase()),
              )}
              onAddPatchNote={(note) =>
                setNotes((old) => [
                  note,
                  ...old.filter((n) => n.id !== note.id),
                ])
              }
              onDeletePatchNote={(id) =>
                setNotes((old) => old.filter((n) => n.id !== id))
              }
              onFetchLivePatchNotes={handleFetchLivePatchNotes}
              isFetchingPatchNotes={actions.isFetchingPatchNotes}
            />
          </>
        )}
        {tab === 4 && (
          <>
            <section className="panel mb-5">
              <h2>Connect your workspace</h2>
              <p>
                1. Detect apps or enter a package. 2. Discover Gemini models. 3.
                Optionally add a bucket for historical reports. Save, then sync
                reviews to verify access.
              </p>
              <p>
                Prefer server environment credentials. Keys entered here are
                stored in this browser.
              </p>
              <div className="row">
                Appearance <ThemeToggle /> Reply tone{" "}
                <select
                  aria-label="Reply tone"
                  className="control"
                  value={config.replyTone}
                  onChange={(e) =>
                    save({
                      replyTone: e.target.value as PlayStoreConfig["replyTone"],
                    })
                  }
                >
                  {[
                    "Professional",
                    "Empathetic & Friendly",
                    "Concise & Direct",
                    "Technical Support",
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
            </section>
            <SettingsTab config={config} onUpdateConfig={save} />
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
