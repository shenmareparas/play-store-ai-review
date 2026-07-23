'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Sparkles, 
  MessageSquare, 
  FileText, 
  Settings, 
  Search,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  HelpCircle,
  Trash2,
  Loader2,
  CloudDownload,
  Filter,
  Star,
  CheckCircle2
} from 'lucide-react';

import { Review, ReleasePatchNote, PlayStoreConfig } from '@/types/playstore';
import { INITIAL_PATCH_NOTES } from '@/data/mockData';
import { ReviewCard } from '@/components/ReviewCard';
import { PatchNotesManager } from '@/components/PatchNotesManager';
import { SettingsTab } from '@/components/SettingsTab';
import { parsePlayConsoleCsv } from '@/lib/csvParser';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

import { ThemeToggle } from '@/components/ThemeToggle';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'reviews' | 'patchnotes' | 'settings'>('reviews');
  
  // State management with localStorage persistence
  const [reviews, setReviews] = useState<Review[]>([]);
  const [patchNotes, setPatchNotes] = useState<ReleasePatchNote[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
      const savedPatch = localStorage.getItem('playstore_ai_patchnotes');
      if (savedPatch) {
        try {
          setPatchNotes(JSON.parse(savedPatch));
        } catch (e) {
          console.error('Failed to parse saved patch notes:', e);
        }
      }

      const savedReviews = localStorage.getItem('playstore_ai_reviews');
      if (savedReviews) {
        try {
          const rawList: Review[] = JSON.parse(savedReviews);
          const cleanAuthorName = (name?: string): string => {
            if (!name) return 'Google Play User';
            const trimmed = name.trim();
            if (!trimmed || trimmed.startsWith('com.') || /^[a-z]{2}(-[a-z0-9]{2,4})?$/i.test(trimmed)) {
              return 'Google Play User';
            }
            return trimmed;
          };

          // Run deduplication pass & authorName cleanup on previously saved reviews
          const map = new Map<string, Review>();
          const signatureMap = new Map<string, string>();
          const getSignature = (r: Review) => `${r.authorName}_${r.reviewText.trim()}_${r.reviewDate.substring(0, 10)}`;

          rawList.forEach(item => {
            const r = { ...item, authorName: cleanAuthorName(item.authorName) };
            const sig = getSignature(r);
            const existingIdBySig = signatureMap.get(sig);
            const targetId = map.has(r.id) ? r.id : existingIdBySig;

            if (targetId && map.has(targetId)) {
              const existing = map.get(targetId)!;
              map.set(targetId, {
                ...r,
                id: targetId,
                aiReply: existing.aiReply || r.aiReply,
                pushedReply: existing.pushedReply || r.pushedReply,
                status: existing.pushedReply || existing.status === 'REPLIED' ? 'REPLIED' : r.status
              });
            } else {
              map.set(r.id, r);
              signatureMap.set(sig, r.id);
            }
          });

          const deduplicated = Array.from(map.values());
          setReviews(deduplicated);
          localStorage.setItem('playstore_ai_reviews', JSON.stringify(deduplicated));
        } catch (e) {
          console.error('Failed to parse saved reviews:', e);
        }
      }
    }
  }, []);

  const updateAndSaveReviews = (updater: (prev: Review[]) => Review[]) => {
    setReviews(prev => {
      const next = updater(prev);
      if (typeof window !== 'undefined') {
        localStorage.setItem('playstore_ai_reviews', JSON.stringify(next));
      }
      return next;
    });
  };

  const mergeReviews = (incomingReviews: Review[]) => {
    const cleanAuthorName = (name?: string): string => {
      if (!name) return 'Google Play User';
      const trimmed = name.trim();
      if (!trimmed || trimmed.startsWith('com.') || /^[a-z]{2}(-[a-z0-9]{2,4})?$/i.test(trimmed)) {
        return 'Google Play User';
      }
      return trimmed;
    };

    updateAndSaveReviews(prev => {
      const map = new Map<string, Review>();
      const signatureMap = new Map<string, string>(); // content signature -> review ID

      const getSignature = (r: Review) => `${r.authorName}_${r.reviewText.trim()}_${r.reviewDate.substring(0, 10)}`;

      // Load existing state
      prev.forEach(item => {
        const r = { ...item, authorName: cleanAuthorName(item.authorName) };
        map.set(r.id, r);
        signatureMap.set(getSignature(r), r.id);
      });

      incomingReviews.forEach(item => {
        const r = { ...item, authorName: cleanAuthorName(item.authorName) };
        const sig = getSignature(r);
        const existingIdBySig = signatureMap.get(sig);
        const targetId = map.has(r.id) ? r.id : existingIdBySig;

        if (targetId && map.has(targetId)) {
          const existing = map.get(targetId)!;
          map.set(targetId, {
            ...r,
            id: targetId,
            aiReply: existing.aiReply || r.aiReply,
            pushedReply: existing.pushedReply || r.pushedReply,
            status: existing.pushedReply || existing.status === 'REPLIED' ? 'REPLIED' : r.status
          });
        } else {
          map.set(r.id, r);
          signatureMap.set(sig, r.id);
        }
      });

      return Array.from(map.values());
    });
  };

  const updateAndSavePatchNotes = (newPatchNotes: ReleasePatchNote[]) => {
    setPatchNotes(newPatchNotes);
    if (typeof window !== 'undefined') {
      localStorage.setItem('playstore_ai_patchnotes', JSON.stringify(newPatchNotes));
    }
  };
  // State management with localStorage persistence
  const [config, setConfig] = useState<PlayStoreConfig>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('playstore_ai_config');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error('Failed to parse saved config:', e);
        }
      }
    }
    return {
      packageName: process.env.NEXT_PUBLIC_DEFAULT_PACKAGE_NAME || '',
      appName: 'Play Store Review AI Assistant',
      geminiApiKey: '',
      autoGenerateOnFetch: true,
      replyTone: 'Empathetic & Friendly',
      isMockMode: true
    };
  });

  const handleUpdateConfig = (newConf: Partial<PlayStoreConfig>) => {
    setConfig(prev => {
      const updated = { ...prev, ...newConf };
      if (typeof window !== 'undefined') {
        localStorage.setItem('playstore_ai_config', JSON.stringify(updated));
      }
      return updated;
    });
  };

  // Comprehensive Filters & Search State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [ratingFilter, setRatingFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [versionFilter, setVersionFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'RATING_LOW' | 'RATING_HIGH'>('NEWEST');

  // Notification toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Update a review reply in local state
  const handleUpdateReply = (reviewId: string, replyText: string, status: Review['status'] = 'PENDING', modelName?: string, translatedReplyText?: string) => {
    updateAndSaveReviews(prev =>
      prev.map(r => {
        if (r.id === reviewId) {
          return {
            ...r,
            status: status || r.status || 'PENDING',
            aiReply: {
              text: replyText,
              translatedText: translatedReplyText || r.aiReply?.translatedText,
              generatedAt: new Date().toISOString(),
              model: modelName || config.geminiModel || (config.geminiApiKey ? 'Gemini AI' : 'smart-fallback-engine')
            }
          };
        }
        return r;
      })
    );
  };

  // Fetch live reviews from Google Play Developer API
  const [isFetchingLive, setIsFetchingLive] = useState(false);

  const handleFetchLiveReviews = async () => {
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

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.isCredentialError) {
          showToast('Service Account JSON missing! Switch to Settings tab to configure credentials.');
          setActiveTab('settings');
        } else {
          showToast(`Fetch error: ${data.error || 'Failed to fetch reviews'}`);
        }
        setIsFetchingLive(false);
        return;
      }

      if (data.reviews && data.reviews.length > 0) {
        mergeReviews(data.reviews);
        showToast(`Successfully fetched & merged ${data.reviews.length} live reviews!`);
      } else {
        showToast('No new reviews returned for this package.');
      }
    } catch (err: any) {
      showToast('Error connecting to live fetch API');
    } finally {
      setIsFetchingLive(false);
    }
  };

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
    // Reset file input value so re-uploading works
    event.target.value = '';
  };

  // Fetch historical reviews directly from Google Cloud Storage bucket URI
  const [isFetchingBucket, setIsFetchingBucket] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('');

  const handleFetchBucketReviews = async () => {
    if (!config.storageBucketUri) {
      showToast('Play Console Storage URI missing! Please configure it in Settings tab.');
      setActiveTab('settings');
      return;
    }

    setIsFetchingBucket(true);
    setSyncStatus('Connecting to Google Cloud Storage bucket...');
    showToast('Syncing all historical review CSVs from Google Cloud Storage...');

    // Animated simulated progress messages while GCS downloads reports
    const interval = setInterval(() => {
      setSyncStatus(prev => {
        if (prev.includes('Connecting')) return 'Scanning monthly review report files...';
        if (prev.includes('Scanning')) return 'Downloading & parsing historical CSV reports...';
        if (prev.includes('Downloading')) return 'Running auto-translation & deduplicating...';
        return 'Finalizing historical review sync...';
      });
    }, 2200);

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

      clearInterval(interval);
      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.isCredentialError || data.isBucketError) {
          showToast(`Cloud Sync error: ${data.error}`);
          setActiveTab('settings');
        } else {
          showToast(`Cloud Sync error: ${data.error || 'Failed to sync from bucket'}`);
        }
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
    } catch (err: any) {
      clearInterval(interval);
      showToast('Error connecting to Cloud Storage API');
    } finally {
      setIsFetchingBucket(false);
      setSyncStatus('');
    }
  };

  // One-click cleaner for any existing duplicate reviews
  const handleCleanDuplicates = () => {
    updateAndSaveReviews(prev => {
      const map = new Map<string, Review>();
      const signatureMap = new Map<string, string>();
      const getSignature = (r: Review) => `${r.authorName}_${r.reviewText.trim()}_${r.reviewDate.substring(0, 10)}`;

      prev.forEach(r => {
        const sig = getSignature(r);
        const existingIdBySig = signatureMap.get(sig);
        const targetId = map.has(r.id) ? r.id : existingIdBySig;

        if (targetId && map.has(targetId)) {
          const existing = map.get(targetId)!;
          map.set(targetId, {
            ...r,
            id: targetId,
            aiReply: existing.aiReply || r.aiReply,
            pushedReply: existing.pushedReply || r.pushedReply,
            status: existing.pushedReply || existing.status === 'REPLIED' ? 'REPLIED' : r.status
          });
        } else {
          map.set(r.id, r);
          signatureMap.set(sig, r.id);
        }
      });

      const cleaned = Array.from(map.values());
      const removedCount = prev.length - cleaned.length;
      showToast(removedCount > 0 ? `Cleaned ${removedCount} duplicate reviews!` : 'No duplicates found!');
      return cleaned;
    });
  };

  // Fetch live release notes from Google Play Developer API
  const [isFetchingPatchNotes, setIsFetchingPatchNotes] = useState(false);

  const handleFetchLivePatchNotes = async () => {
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

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.isCredentialError) {
          showToast('Service Account JSON missing! Configure in Settings tab.');
          setActiveTab('settings');
        } else {
          showToast(`Patch notes error: ${data.error || 'Failed to fetch release notes'}`);
        }
        setIsFetchingPatchNotes(false);
        return;
      }

      if (data.patchNotes && data.patchNotes.length > 0) {
        updateAndSavePatchNotes(data.patchNotes);
        showToast(`Successfully fetched ${data.patchNotes.length} release tracks from Google Play!`);
      } else {
        showToast('No release notes found on Google Play Console for this package.');
      }
    } catch (err: any) {
      showToast('Error connecting to release notes API');
    } finally {
      setIsFetchingPatchNotes(false);
    }
  };

  // Automatically fetch live reviews and patch notes on app load if credentials are configured
  React.useEffect(() => {
    if (config.packageName && config.serviceAccountJson) {
      handleFetchLiveReviews();
      handleFetchLivePatchNotes();
    }
  }, []);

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
    } catch (err) {
      showToast('Failed to push response');
    }
  };

  const [isBatchGenerating, setIsBatchGenerating] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(null);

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
    const CONCURRENCY = 4; // Process 4 AI requests in parallel for optimum speed & rate limit safety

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

            const data = await res.json();
            if (data.success && data.replyText) {
              handleUpdateReply(review.id, data.replyText, 'PENDING', data.model, data.translatedReplyText);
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

  // Dynamic app version list extracted from live reviews
  const availableVersions = useMemo(() => {
    const versions = new Set<string>();
    reviews.forEach(r => {
      if (r.metadata.appVersionName) versions.add(r.metadata.appVersionName);
    });
    return Array.from(versions);
  }, [reviews]);

  // Enhanced filtering & sorting logic
  const filteredReviews = useMemo(() => {
    return reviews
      .filter(r => {
        // Search text matching (author, text, or device)
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchAuthor = r.authorName.toLowerCase().includes(q);
          const matchText = r.reviewText.toLowerCase().includes(q);
          const matchDevice = r.metadata.deviceName.toLowerCase().includes(q);
          if (!matchAuthor && !matchText && !matchDevice) return false;
        }

        // Rating filter
        if (ratingFilter !== 'ALL' && r.rating !== Number(ratingFilter)) return false;

        // Status filter
        if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;

        // App version filter
        if (versionFilter !== 'ALL' && r.metadata.appVersionName !== versionFilter) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'NEWEST') {
          return new Date(b.reviewDate).getTime() - new Date(a.reviewDate).getTime();
        }
        if (sortBy === 'OLDEST') {
          return new Date(a.reviewDate).getTime() - new Date(b.reviewDate).getTime();
        }
        if (sortBy === 'RATING_LOW') {
          return a.rating - b.rating;
        }
        if (sortBy === 'RATING_HIGH') {
          return b.rating - a.rating;
        }
        return 0;
      });
  }, [reviews, searchQuery, ratingFilter, statusFilter, versionFilter, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    setRatingFilter('ALL');
    setStatusFilter('ALL');
    setVersionFilter('ALL');
    setSortBy('NEWEST');
  };

  const hasActiveFilters = searchQuery !== '' || ratingFilter !== 'ALL' || statusFilter !== 'ALL' || versionFilter !== 'ALL' || sortBy !== 'NEWEST';

  const pendingCount = reviews.filter(r => r.status === 'PENDING').length;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans pb-16">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-popover border border-border text-popover-foreground px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-xs">
          <Sparkles className="w-3.5 h-3.5 text-muted-foreground" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-muted border border-border flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-foreground" />
            </div>
            <h1 className="text-sm font-semibold tracking-tight text-foreground">
              Play Store AI Console
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Navigation Tabs */}
            <nav className="flex items-center gap-1 bg-muted/50 border border-border/80 p-1 rounded-xl">
              <Button
                variant={activeTab === 'reviews' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('reviews')}
                className="h-7 text-xs gap-2"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Reviews
                {pendingCount > 0 && (
                  <Badge variant="outline" className="h-4 px-1 text-[10px] font-mono">
                    {pendingCount}
                  </Badge>
                )}
              </Button>

              <Button
                variant={activeTab === 'patchnotes' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('patchnotes')}
                className="h-7 text-xs gap-2"
              >
                <FileText className="w-3.5 h-3.5" />
                Patch Notes ({isMounted ? patchNotes.length : 0})
              </Button>

              <Button
                variant={activeTab === 'settings' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab('settings')}
                className="h-7 text-xs gap-2"
              >
                <Settings className="w-3.5 h-3.5" />
                Settings
              </Button>
            </nav>

            {/* Light / Dark / System Theme Toggle */}
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        {activeTab === 'reviews' && (
          <div className="space-y-6">
            {/* Header Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Live User Reviews & AI Responses</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  AI drafts responses considering rating, device specifications, and release notes.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleCsvFileUpload}
                    />
                    <span className="inline-flex items-center justify-center rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 px-3 gap-1.5">
                      <Upload className="w-3.5 h-3.5" /> Import CSV
                    </span>
                  </label>
                  <Dialog>
                    <DialogTrigger render={
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" title="How to export CSV from Play Console">
                        <HelpCircle className="w-3.5 h-3.5" />
                      </Button>
                    } />
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                          <FileText className="w-4 h-4 text-emerald-500" /> How to Import Older Play Console Reviews
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground pt-1">
                          Follow these steps to import older historical reviews into this app with official Review IDs:
                        </DialogDescription>
                      </DialogHeader>
                      <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                        <li>Open <a href="https://play.google.com/console" target="_blank" rel="noreferrer" className="text-blue-500 underline font-medium">Google Play Console</a> and select your app.</li>
                        <li>In the left sidebar, navigate to <strong>Download reports &gt; Reviews</strong> (or <strong>Quality &gt; Reviews &gt; Export CSV</strong>).</li>
                        <li>Download your monthly or annual review report CSV file.</li>
                        <li>Click the <strong>Import CSV</strong> button and select the downloaded file.</li>
                        <li>All historical reviews will be imported into your saved database with valid <code className="font-mono text-[11px] bg-muted px-1 rounded">Review ID</code>s, allowing you to generate AI replies and push them directly to Play Store!</li>
                      </ol>
                    </DialogContent>
                  </Dialog>
                </div>

                <Button 
                  size="sm" 
                  variant="outline"
                  disabled={isFetchingBucket}
                  onClick={handleFetchBucketReviews} 
                  className="gap-2 text-xs font-medium border-sky-500/30 text-sky-400 hover:bg-sky-500/10"
                >
                  {isFetchingBucket ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                      Syncing Storage...
                    </>
                  ) : (
                    <>
                      <CloudDownload className="w-3.5 h-3.5" /> 
                      Sync Cloud Storage
                    </>
                  )}
                </Button>

                <Button 
                  size="sm" 
                  variant="default"
                  disabled={isFetchingLive}
                  onClick={handleFetchLiveReviews} 
                  className="gap-2 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <Sparkles className="w-3.5 h-3.5" /> 
                  {isFetchingLive ? 'Fetching Live...' : 'Fetch Live Reviews'}
                </Button>

                <Button 
                  size="sm" 
                  variant="secondary" 
                  onClick={handleBatchGenerate} 
                  disabled={isBatchGenerating}
                  className="gap-2 text-xs font-medium"
                >
                  {isBatchGenerating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                      <span>Batching ({batchProgress?.current || 0}/{batchProgress?.total || 0})...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>Batch Reply</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Cloud Storage Progress Status Banner */}
            {isFetchingBucket && (
              <div className="bg-sky-500/10 border border-sky-500/30 p-4 rounded-xl space-y-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center justify-between text-xs font-medium text-sky-400">
                  <span className="flex items-center gap-2 font-mono">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {syncStatus || 'Syncing historical review reports from Google Cloud Storage...'}
                  </span>
                  <Badge variant="outline" className="text-[10px] border-sky-500/40 text-sky-400 animate-pulse">
                    ALL HISTORICAL MONTHS
                  </Badge>
                </div>
                <div className="w-full bg-sky-950/60 rounded-full h-2 overflow-hidden border border-sky-500/20">
                  <div className="bg-gradient-to-r from-sky-500 via-blue-400 to-indigo-500 h-full rounded-full animate-pulse w-full transition-all duration-500" />
                </div>
              </div>
            )}

            {/* Comprehensive Search & Filter Control Bar */}
            <div className="bg-card/70 backdrop-blur-md border border-border/80 p-4 rounded-2xl space-y-3.5 shadow-xs">
              {/* Search & Sort Row */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {/* Search Bar */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/70" />
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search reviews by keyword, user name, device, or text..."
                    className="pl-9 h-9 text-xs bg-background/80 border-border/70 focus-visible:ring-primary/30 rounded-xl"
                  />
                </div>

                {/* Sort dropdown */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground font-medium shrink-0 flex items-center gap-1.5 font-mono">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-primary/70" /> Sort By:
                  </span>
                  <Select value={sortBy} onValueChange={(val: any) => val && setSortBy(val)}>
                    <SelectTrigger className="w-[145px] h-9 text-xs bg-background/80 border-border/70 rounded-xl font-medium">
                      <SelectValue placeholder="Sort Order" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NEWEST">📅 Newest First</SelectItem>
                      <SelectItem value="OLDEST">⏳ Oldest First</SelectItem>
                      <SelectItem value="RATING_LOW">⚠️ Lowest Rating</SelectItem>
                      <SelectItem value="RATING_HIGH">⭐ Highest Rating</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Filter Badges & Selects Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/50">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground font-mono mr-1">
                    <Filter className="w-3.5 h-3.5 text-primary/70" /> Filters:
                  </div>

                  {/* Rating Filter */}
                  <Select value={ratingFilter} onValueChange={(val) => val && setRatingFilter(val)}>
                    <SelectTrigger className="w-[130px] h-8 text-xs bg-background/80 border-border/70 rounded-xl">
                      <SelectValue placeholder="All Ratings" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">⭐ All Ratings</SelectItem>
                      <SelectItem value="1">⭐ 1 Star Only</SelectItem>
                      <SelectItem value="2">⭐⭐ 2 Stars Only</SelectItem>
                      <SelectItem value="3">⭐⭐⭐ 3 Stars Only</SelectItem>
                      <SelectItem value="4">⭐⭐⭐⭐ 4 Stars Only</SelectItem>
                      <SelectItem value="5">⭐⭐⭐⭐⭐ 5 Stars Only</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Status Filter */}
                  <Select value={statusFilter} onValueChange={(val) => val && setStatusFilter(val)}>
                    <SelectTrigger className="w-[140px] h-8 text-xs bg-background/80 border-border/70 rounded-xl">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">📋 All Statuses</SelectItem>
                      <SelectItem value="PENDING">⏳ Pending Reply</SelectItem>
                      <SelectItem value="REPLIED">✅ Pushed to Store</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* App Version Filter */}
                  {availableVersions.length > 0 && (
                    <Select value={versionFilter} onValueChange={(val) => val && setVersionFilter(val)}>
                      <SelectTrigger className="w-[130px] h-8 text-xs bg-background/80 border-border/70 rounded-xl">
                        <SelectValue placeholder="All Versions" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">🚀 All Versions</SelectItem>
                        {availableVersions.map(ver => (
                          <SelectItem key={ver} value={ver}>v{ver}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {/* Reset Filters button */}
                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={resetFilters}
                      className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-xl gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-400" /> Reset Filters
                    </Button>
                  )}

                  {/* Clean Duplicates button */}
                  {reviews.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCleanDuplicates}
                      className="h-8 px-2.5 text-xs text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-xl gap-1.5 font-mono"
                      title="Remove any existing duplicate reviews from local storage"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Deduplicate Storage
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-mono">
                  <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 text-[11px] px-2.5 py-0.5 rounded-full font-semibold">
                    Showing {filteredReviews.length} of {reviews.length} reviews
                  </Badge>
                </div>
              </div>
            </div>

            {/* Review Feed */}
            <div className="space-y-4">
              {filteredReviews.length > 0 ? (
                filteredReviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    patchNotes={patchNotes}
                    apiKey={config.geminiApiKey}
                    model={config.geminiModel}
                    replyTone={config.replyTone}
                    customSystemPrompt={config.customSystemPrompt}
                    onUpdateReply={handleUpdateReply}
                    onPushReply={handlePushReply}
                  />
                ))
              ) : (
                <div className="py-16 text-center text-muted-foreground text-xs bg-muted/20 border border-border/60 rounded-2xl flex flex-col items-center justify-center gap-2">
                  <MessageSquare className="w-8 h-8 text-muted-foreground/50" />
                  <p className="font-semibold text-foreground text-sm">No Reviews Loaded</p>
                  <p className="max-w-md text-xs text-muted-foreground">
                    Click <span className="font-medium text-foreground">Fetch Live Reviews</span> to sync recent reviews, or use <span className="font-medium text-foreground">Import CSV</span> to load older historical review reports exported from Google Play Console.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'patchnotes' && (
          <PatchNotesManager
            patchNotes={patchNotes}
            onAddPatchNote={(note) => setPatchNotes([note, ...patchNotes])}
            onDeletePatchNote={(id) => setPatchNotes(patchNotes.filter(p => p.id !== id))}
            onFetchLivePatchNotes={handleFetchLivePatchNotes}
            isFetchingPatchNotes={isFetchingPatchNotes}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            config={config}
            onUpdateConfig={handleUpdateConfig}
          />
        )}
      </main>
    </div>
  );
}
