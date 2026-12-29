import React, { useState, useCallback, useEffect } from "react";
import { Review, ReleasePatchNote, PlayStoreConfig } from "@/types/playstore";
import { parsePlayConsoleCsv } from "@/lib/csvParser";

interface UsePlayStoreActionsProps {
  config: PlayStoreConfig;
  mergeReviews: (incoming: Review[], source: Review["source"]) => void;
  updateAndSavePatchNotes: (newNotes: ReleasePatchNote[]) => void;
  setActiveTab: (tab: "reviews" | "patchnotes" | "settings") => void;
  showToast: (msg: string) => void;
}

export function usePlayStoreActions({
  config,
  mergeReviews,
  updateAndSavePatchNotes,
  setActiveTab,
  showToast,
}: UsePlayStoreActionsProps) {
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [isFetchingBucket, setIsFetchingBucket] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>("");
  const [isFetchingPatchNotes, setIsFetchingPatchNotes] = useState(false);

  // Cycle sync status messaging during bucket fetch with cleanup on unmount
  useEffect(() => {
    if (!isFetchingBucket) return;
    const interval = setInterval(() => {
      setSyncStatus((prev) => {
        if (prev.includes("Connecting"))
          return "Scanning monthly review report files...";
        if (prev.includes("Scanning"))
          return "Downloading & parsing historical CSV reports...";
        if (prev.includes("Downloading"))
          return "Running auto-translation & deduplicating...";
        return "Finalizing historical review sync...";
      });
    }, 2200);

    return () => clearInterval(interval);
  }, [isFetchingBucket]);

  // Fetch live reviews from Google Play Developer API
  const handleFetchLiveReviews = useCallback(async () => {
    setIsFetchingLive(true);
    showToast(
      `Connecting to Google Play Developer API for ${config.packageName}...`,
    );

    try {
      const res = await fetch("/api/fetch-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageName: config.packageName,
          serviceAccountJson: config.serviceAccountJson,
          apiKey: config.geminiApiKey,
          maxResults: 1000,
        }),
      });

      if (!res.ok) {
        const errData = await res
          .json()
          .catch(() => ({ error: "Failed to fetch live reviews" }));
        if (errData.isCredentialError) {
          showToast(
            "Service Account JSON missing! Switch to Settings tab to configure credentials.",
          );
          setActiveTab("settings");
        } else {
          showToast(
            `Fetch error: ${errData.error || "Failed to fetch reviews"}`,
          );
        }
        setIsFetchingLive(false);
        return;
      }

      const data = await res.json();
      if (!data.success) {
        showToast(`Fetch error: ${data.error || "Failed to fetch reviews"}`);
        setIsFetchingLive(false);
        return;
      }

      mergeReviews(data.reviews || [], "Live");
      if (data.reviews && data.reviews.length > 0) {
        showToast(
          `Successfully fetched & merged ${data.reviews.length} live reviews!`,
        );
      } else {
        showToast("No new reviews returned for this package.");
      }
    } catch {
      showToast("Error connecting to live fetch API");
    } finally {
      setIsFetchingLive(false);
    }
  }, [
    config.packageName,
    config.serviceAccountJson,
    config.geminiApiKey,
    mergeReviews,
    setActiveTab,
    showToast,
  ]);

  // Handle Play Console CSV Import
  const handleCsvFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const content = e.target?.result as string;
      if (content) {
        const importedReviews = await parsePlayConsoleCsv(
          content,
          config.packageName,
        );
        if (importedReviews.length > 0) {
          mergeReviews(importedReviews, "CSV");
          showToast(
            `Successfully imported ${importedReviews.length} reviews from Play Console CSV!`,
          );
        } else {
          showToast("Could not find valid reviews in uploaded CSV file.");
        }
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  // Fetch historical reviews directly from Google Cloud Storage bucket URI
  const handleFetchBucketReviews = async () => {
    if (!config.packageName) {
      showToast(
        "Set a package in Settings before syncing historical reviews.",
      );
      setActiveTab("settings");
      return;
    }

    setIsFetchingBucket(true);
    setSyncStatus("Connecting to Google Cloud Storage bucket...");
    showToast(
      "Syncing all historical review CSVs from Google Cloud Storage...",
    );

    try {
      const res = await fetch("/api/fetch-bucket-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storageBucketUri: config.storageBucketUri,
          serviceAccountJson: config.serviceAccountJson,
          packageName: config.packageName,
        }),
      });

      if (!res.ok) {
        const errData = await res
          .json()
          .catch(() => ({ error: "Failed to sync from bucket" }));
        if (errData.isCredentialError || errData.isBucketError) {
          showToast(`Cloud Sync error: ${errData.error}`);
          setActiveTab("settings");
        } else {
          showToast(
            `Cloud Sync error: ${errData.error || "Failed to sync from bucket"}`,
          );
        }
        return;
      }

      const data = await res.json();
      if (!data.success) {
        showToast(
          `Cloud Sync error: ${data.error || "Failed to sync from bucket"}`,
        );
        return;
      }

      if (data.reviews && data.reviews.length > 0) {
        mergeReviews(data.reviews, "Cloud");
        showToast(
          `Successfully synced ${data.reviews.length} historical reviews across all reports!`,
        );
      } else {
        showToast("No review CSV reports found in Cloud Storage bucket.");
      }
    } catch {
      showToast("Error connecting to Cloud Storage API");
    } finally {
      setIsFetchingBucket(false);
      setSyncStatus("");
    }
  };

  // Fetch live release notes from Google Play Developer API
  const handleFetchLivePatchNotes = useCallback(async () => {
    setIsFetchingPatchNotes(true);
    showToast(
      `Fetching release notes from Google Play Console for ${config.packageName}...`,
    );

    try {
      const res = await fetch("/api/fetch-patchnotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageName: config.packageName,
          serviceAccountJson: config.serviceAccountJson,
        }),
      });

      if (!res.ok) {
        const errData = await res
          .json()
          .catch(() => ({ error: "Failed to fetch release notes" }));
        if (errData.isCredentialError) {
          showToast("Service Account JSON missing! Configure in Settings tab.");
          setActiveTab("settings");
        } else {
          showToast(
            `Patch notes error: ${errData.error || "Failed to fetch release notes"}`,
          );
        }
        setIsFetchingPatchNotes(false);
        return;
      }

      const data = await res.json();
      if (!data.success) {
        showToast(
          `Patch notes error: ${data.error || "Failed to fetch release notes"}`,
        );
        setIsFetchingPatchNotes(false);
        return;
      }

      if (data.patchNotes && data.patchNotes.length > 0) {
        updateAndSavePatchNotes(data.patchNotes);
        showToast(
          `Successfully fetched ${data.patchNotes.length} release tracks from Google Play!`,
        );
      } else {
        showToast(
          "No release notes found on Google Play Console for this package.",
        );
      }
    } catch {
      showToast("Error connecting to release notes API");
    } finally {
      setIsFetchingPatchNotes(false);
    }
  }, [
    config.packageName,
    config.serviceAccountJson,
    updateAndSavePatchNotes,
    setActiveTab,
    showToast,
  ]);

  // Push reply directly to Google Play
  return {
    isFetchingLive,
    handleFetchLiveReviews,
    handleCsvFileUpload,
    isFetchingBucket,
    syncStatus,
    handleFetchBucketReviews,
    isFetchingPatchNotes,
    handleFetchLivePatchNotes,
  };
}
