import React, { useState, useCallback, useEffect } from 'react';
import { Review, ReleasePatchNote, PlayStoreConfig } from '@/types/playstore';
import { parsePlayConsoleCsv } from '@/lib/csvParser';

interface UsePlayStoreActionsProps {
  config: PlayStoreConfig;
  reviews: Review[];
  patchNotes: ReleasePatchNote[];
  updateAndSaveReviews: (updater: (prev: Review[]) => Review[]) => void;
  mergeReviews: (incoming: Review[]) => void;
  updateAndSavePatchNotes: (newNotes: ReleasePatchNote[]) => void;
  setActiveTab: (tab: 'reviews' | 'patchnotes' | 'settings') => void;
  showToast: (msg: string) => void;
  handleUpdateReply: (reviewId: string, replyText: string, status?: Review['status'], modelName?: string, translatedReplyText?: string) => void;
}

export function usePlayStoreActions({
  config,
  reviews,
  patchNotes,
  updateAndSaveReviews,
  mergeReviews,
  updateAndSavePatchNotes,
  setActiveTab,
  showToast,
  handleUpdateReply
}: UsePlayStoreActionsProps) {
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [isFetchingBucket, setIsFetchingBucket] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [isFetchingPatchNotes, setIsFetchingPatchNotes] = useState(false);
  const [isBatchGenerating, setIsBatchGenerating] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(null);

  // Cycle sync status messaging during bucket fetch with cleanup on unmount
  useEffect(() => {
    if (!isFetchingBucket) return;
    const interval = setInterval(() => {
      setSyncStatus(prev => {
        if (prev.includes('Connecting')) return 'Scanning monthly review report files...';
        if (prev.includes('Scanning')) return 'Downloading & parsing historical CSV reports...';
        if (prev.includes('Downloading')) return 'Running auto-translation & deduplicating...';
        return 'Finalizing historical review sync...';
      });
    }, 2200);

    return () => clearInterval(interval);
  }, [isFetchingBucket]);

  // Fetch live reviews from Google Play Developer API
  const handleFetchLiveReviews = useCallback(async () => {
    setIsFetchingLive(true);
    showToast(`Connecting to Google Play Developer API for ${config.packageName}...`);

    try {
      const res = await fetch('/api/fetch-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageName: config.packageName,
          serviceAccountJson: config.serviceAccountJson,
          apiKey: config.geminiApiKey,
          maxResults: 1000
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Failed to fetch live reviews' }));
        if (errData.isCredentialError) {
          showToast('Service Account JSON missing! Switch to Settings tab to configure credentials.');
          setActiveTab('settings');
        } else {
          showToast(`Fetch error: ${errData.error || 'Failed to fetch reviews'}`);
        }
        setIsFetchingLive(false);
        return;
      }

      const data = await res.json();
      if (!data.success) {
        showToast(`Fetch error: ${data.error || 'Failed to fetch reviews'}`);
        setIsFetchingLive(false);
        return;
      }

      if (data.reviews && data.reviews.length > 0) {
        mergeReviews(data.reviews);
        showToast(`Successfully fetched & merged ${data.reviews.length} live reviews!`);
      } else {
        showToast('No new reviews returned for this package.');
      }
    } catch {
      showToast('Error connecting to live fetch API');
    } finally {
      setIsFetchingLive(false);
    }
  }, [config.packageName, config.serviceAccountJson, config.geminiApiKey, mergeReviews, setActiveTab, showToast]);

  // Handle Play Console CSV Import
  const handleCsvFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const content = e.target?.result as string;
      if (content) {
        const importedReviews = await parsePlayConsoleCsv(content, config.packageName);
        if (importedReviews.length > 0) {
          mergeReviews(importedReviews);
          showToast(`Successfully imported ${importedReviews.length} reviews from Play Console CSV!`);
        } else {
          showToast('Could not find valid reviews in uploaded CSV file.');
        }
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  // Fetch historical reviews directly from Google Cloud Storage bucket URI
  const handleFetchBucketReviews = async () => {
    if (!config.storageBucketUri) {
      showToast('Play Console Storage URI missing! Please configure it in Settings tab.');
      setActiveTab('settings');
      return;
    }

    setIsFetchingBucket(true);
    setSyncStatus('Connecting to Google Cloud Storage bucket...');
    showToast('Syncing all historical review CSVs from Google Cloud Storage...');

    try {
      const res = await fetch('/api/fetch-bucket-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storageBucketUri: config.storageBucketUri,
          serviceAccountJson: config.serviceAccountJson,
          packageName: config.packageName
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Failed to sync from bucket' }));
        if (errData.isCredentialError || errData.isBucketError) {
          showToast(`Cloud Sync error: ${errData.error}`);
          setActiveTab('settings');
        } else {
          showToast(`Cloud Sync error: ${errData.error || 'Failed to sync from bucket'}`);
        }
        return;
      }

      const data = await res.json();
      if (!data.success) {
        showToast(`Cloud Sync error: ${data.error || 'Failed to sync from bucket'}`);
        return;
      }

      if (data.reviews && data.reviews.length > 0) {
        updateAndSaveReviews(() => {
          const map = new Map<string, Review>();
          data.reviews.forEach((r: Review) => map.set(r.id, r));
          return Array.from(map.values());
        });
        showToast(`Successfully synced ${data.reviews.length} historical reviews across all reports!`);
      } else {
        showToast('No review CSV reports found in Cloud Storage bucket.');
      }
    } catch {
      showToast('Error connecting to Cloud Storage API');
    } finally {
      setIsFetchingBucket(false);
      setSyncStatus('');
    }
  };

  // Fetch live release notes from Google Play Developer API
  const handleFetchLivePatchNotes = useCallback(async () => {
    setIsFetchingPatchNotes(true);
    showToast(`Fetching release notes from Google Play Console for ${config.packageName}...`);

    try {
      const res = await fetch('/api/fetch-patchnotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageName: config.packageName,
          serviceAccountJson: config.serviceAccountJson
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Failed to fetch release notes' }));
        if (errData.isCredentialError) {
          showToast('Service Account JSON missing! Configure in Settings tab.');
          setActiveTab('settings');
        } else {
          showToast(`Patch notes error: ${errData.error || 'Failed to fetch release notes'}`);
        }
        setIsFetchingPatchNotes(false);
        return;
      }

      const data = await res.json();
      if (!data.success) {
        showToast(`Patch notes error: ${data.error || 'Failed to fetch release notes'}`);
        setIsFetchingPatchNotes(false);
        return;
      }

      if (data.patchNotes && data.patchNotes.length > 0) {
        updateAndSavePatchNotes(data.patchNotes);
        showToast(`Successfully fetched ${data.patchNotes.length} release tracks from Google Play!`);
      } else {
        showToast('No release notes found on Google Play Console for this package.');
      }
    } catch {
      showToast('Error connecting to release notes API');
    } finally {
      setIsFetchingPatchNotes(false);
    }
  }, [config.packageName, config.serviceAccountJson, updateAndSavePatchNotes, setActiveTab, showToast]);

  // Push reply directly to Google Play
  const handlePushReply = async (reviewId: string, replyText: string) => {
    try {
      const res = await fetch('/api/push-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewId,
          replyText,
          packageName: config.packageName,
          serviceAccountJson: config.serviceAccountJson
        })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Failed to push response' }));
        showToast(`Push failed: ${errData.error || 'Failed to push response'}`);
        return;
      }
      const data = await res.json();
      if (data.success) {
        updateAndSaveReviews(prev =>
          prev.map(r => {
            if (r.id === reviewId) {
              return {
                ...r,
                status: 'REPLIED',
                pushedReply: {
                  text: replyText,
                  pushedAt: data.pushedAt,
                  pushedBy: 'Google Play Console API'
                }
              };
            }
            return r;
          })
        );
        showToast('Directly pushed reply to Google Play Console!');
      } else {
        if (data.isCredentialError) {
          showToast('Service Account JSON required! Please configure in Settings tab.');
          setActiveTab('settings');
        } else {
          showToast(`Push failed: ${data.error}`);
        }
      }
    } catch {
      showToast('Failed to push response');
    }
  };

  // Optimized Batch generate missing replies with controlled concurrency
  const handleBatchGenerate = async () => {
    const pendingReviews = reviews.filter(r => !r.aiReply && r.status !== 'REPLIED');
    if (pendingReviews.length === 0) {
      showToast('All reviews already have AI draft responses!');
      return;
    }

    setIsBatchGenerating(true);
    const total = pendingReviews.length;
    setBatchProgress({ current: 0, total });
    showToast(`Starting concurrent batch generation for ${total} reviews...`);

    let completed = 0;
    const CONCURRENCY = 4;

    for (let i = 0; i < pendingReviews.length; i += CONCURRENCY) {
      const chunk = pendingReviews.slice(i, i + CONCURRENCY);
      await Promise.all(
        chunk.map(async (review) => {
          try {
            const res = await fetch('/api/generate-reply', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                reviewText: review.reviewText,
                rating: review.rating,
                authorName: review.authorName,
                metadata: review.metadata,
                patchNotes,
                replyTone: config.replyTone,
                customSystemPrompt: config.customSystemPrompt,
                apiKey: config.geminiApiKey,
                model: config.geminiModel
              })
            });

            if (res.ok) {
              const data = await res.json();
              if (data.success && data.replyText) {
                handleUpdateReply(review.id, data.replyText, 'PENDING', data.model, data.translatedReplyText);
              }
            }
          } catch (err) {
            console.error(`Batch generation error for review ${review.id}:`, err);
          } finally {
            completed++;
            setBatchProgress({ current: completed, total });
          }
        })
      );
    }

    setIsBatchGenerating(false);
    setBatchProgress(null);
    showToast(`Batch AI responses complete! Generated ${completed} of ${total} draft replies.`);
  };

  return {
    isFetchingLive,
    handleFetchLiveReviews,
    handleCsvFileUpload,
    isFetchingBucket,
    syncStatus,
    handleFetchBucketReviews,
    isFetchingPatchNotes,
    handleFetchLivePatchNotes,
    handlePushReply,
    isBatchGenerating,
    batchProgress,
    handleBatchGenerate
  };
}
