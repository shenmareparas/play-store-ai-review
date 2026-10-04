'use client';

import React, { useState, useMemo, useEffect, useCallback, useSyncExternalStore } from 'react';
import { Sparkles, AlertTriangle, X, ExternalLink, Clock } from 'lucide-react';

import { Review, ReleasePatchNote, PlayStoreConfig, PLAYSTORE_STORAGE_KEYS } from '@/types/playstore';
import { PatchNotesManager } from '@/components/PatchNotesManager';
import { SettingsTab } from '@/components/SettingsTab';
import { NavigationHeader } from '@/components/NavigationHeader';
import { ReviewFilterBar } from '@/components/ReviewFilterBar';
import { ReviewsHeaderControls } from '@/components/ReviewsHeaderControls';
import { ReviewFeed } from '@/components/ReviewFeed';

import { deduplicateReviews } from '@/lib/reviewDedupe';
import { usePlayStoreActions } from '@/hooks/usePlayStoreActions';
import { QuotaToast } from '@/components/QuotaToast';

const emptySubscribe = () => () => {};

export default function Home() {
  const [activeTab, setActiveTab] = useState<'reviews' | 'patchnotes' | 'settings'>('reviews');
  
  // State management with localStorage persistence
  const [reviews, setReviews] = useState<Review[]>([]);
  const [patchNotes, setPatchNotes] = useState<ReleasePatchNote[]>([]);
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedPatch = localStorage.getItem(PLAYSTORE_STORAGE_KEYS.PATCHNOTES) || localStorage.getItem(PLAYSTORE_STORAGE_KEYS.LEGACY_PATCHNOTES);
      if (savedPatch) {
        try {
          setPatchNotes(JSON.parse(savedPatch));
        } catch (e) {
          console.error('Failed to parse saved patch notes:', e);
        }
      }

      const savedReviews = localStorage.getItem(PLAYSTORE_STORAGE_KEYS.REVIEWS) || localStorage.getItem(PLAYSTORE_STORAGE_KEYS.LEGACY_REVIEWS);
      if (savedReviews) {
        try {
          const rawList: Review[] = JSON.parse(savedReviews);
          const deduplicated = deduplicateReviews(rawList);
          setReviews(deduplicated);
          localStorage.setItem(PLAYSTORE_STORAGE_KEYS.REVIEWS, JSON.stringify(deduplicated));
        } catch (e) {
          console.error('Failed to parse saved reviews:', e);
        }
      }
    }
  }, []);

  const updateAndSaveReviews = useCallback((updater: (prev: Review[]) => Review[]) => {
    setReviews(prev => updater(prev));
  }, []);

  useEffect(() => {
    if (isMounted && typeof window !== 'undefined') {
      localStorage.setItem(PLAYSTORE_STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
    }
  }, [reviews, isMounted]);

  const mergeReviews = useCallback((incomingReviews: Review[]) => {
    updateAndSaveReviews(prev => deduplicateReviews(prev, incomingReviews));
  }, [updateAndSaveReviews]);

  const updateAndSavePatchNotes = useCallback((newPatchNotes: ReleasePatchNote[]) => {
    setPatchNotes(newPatchNotes);
    if (typeof window !== 'undefined') {
      localStorage.setItem(PLAYSTORE_STORAGE_KEYS.PATCHNOTES, JSON.stringify(newPatchNotes));
    }
  }, []);

  const [config, setConfig] = useState<PlayStoreConfig>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(PLAYSTORE_STORAGE_KEYS.CONFIG) || localStorage.getItem(PLAYSTORE_STORAGE_KEYS.LEGACY_CONFIG);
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

  useEffect(() => {
    if (isMounted && typeof window !== 'undefined') {
      localStorage.setItem(PLAYSTORE_STORAGE_KEYS.CONFIG, JSON.stringify(config));
    }
  }, [config, isMounted]);

  const handleUpdateConfig = (newConf: Partial<PlayStoreConfig>) => {
    setConfig(prev => ({ ...prev, ...newConf }));
  };

  // Comprehensive Filters & Search State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [ratingFilter, setRatingFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [versionFilter, setVersionFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'RATING_LOW' | 'RATING_HIGH'>('NEWEST');

  // Notification toast state (only dismisses when clicking X)
  const [toast, setToast] = useState<{
    message: string;
    type?: 'info' | 'warning' | 'error';
  } | null>(null);

  const showToast = useCallback((msg: string, type: 'info' | 'warning' | 'error' = 'info') => {
    setToast({ message: msg, type });
  }, []);

  // Update a review reply in local state
  const handleUpdateReply = useCallback((
    reviewId: string,
    replyText: string,
    status: Review['status'] = 'PENDING',
    modelName?: string,
    translatedReplyText?: string,
    fallbackReason?: string
  ) => {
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
              model: modelName || config.geminiModel || (config.geminiApiKey ? 'Gemini AI' : 'smart-fallback-engine'),
              fallbackReason: fallbackReason !== undefined ? fallbackReason : r.aiReply?.fallbackReason
            }
          };
        }
        return r;
      })
    );
  }, [updateAndSaveReviews, config.geminiModel, config.geminiApiKey]);

  const {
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
  } = usePlayStoreActions({
    config,
    reviews,
    patchNotes,
    updateAndSaveReviews,
    mergeReviews,
    updateAndSavePatchNotes,
    setActiveTab,
    showToast,
    handleUpdateReply
  });

  // One-click cleaner for any existing duplicate reviews
  const handleCleanDuplicates = () => {
    const cleaned = deduplicateReviews(reviews);
    const removedCount = reviews.length - cleaned.length;
    updateAndSaveReviews(() => cleaned);
    showToast(removedCount > 0 ? `Cleaned ${removedCount} duplicate reviews!` : 'No duplicates found!');
  };

  // Automatically fetch live reviews and patch notes on app load if credentials are configured
  useEffect(() => {
    if (isMounted && config.packageName && config.serviceAccountJson) {
      handleFetchLiveReviews();
      handleFetchLivePatchNotes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted, config.packageName, config.serviceAccountJson]);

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
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchAuthor = r.authorName.toLowerCase().includes(q);
          const matchText = r.reviewText.toLowerCase().includes(q);
          const matchDevice = r.metadata.deviceName.toLowerCase().includes(q);
          if (!matchAuthor && !matchText && !matchDevice) return false;
        }

        if (ratingFilter !== 'ALL' && r.rating !== Number(ratingFilter)) return false;
        if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
        if (versionFilter !== 'ALL' && r.metadata.appVersionName !== versionFilter) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'NEWEST') return new Date(b.reviewDate).getTime() - new Date(a.reviewDate).getTime();
        if (sortBy === 'OLDEST') return new Date(a.reviewDate).getTime() - new Date(b.reviewDate).getTime();
        if (sortBy === 'RATING_LOW') return a.rating - b.rating;
        if (sortBy === 'RATING_HIGH') return b.rating - a.rating;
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
    <div className="min-h-dvh bg-background text-foreground font-sans pb-16">
      {/* Toast Notification with Live Countdown */}
      <QuotaToast toast={toast} onDismiss={() => setToast(null)} />

      {/* Navigation Header */}
      <NavigationHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingCount={pendingCount}
        patchNotesCount={patchNotes.length}
        isMounted={isMounted}
      />

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        {activeTab === 'reviews' && (
          <div className="space-y-6">
            <ReviewsHeaderControls
              handleCsvFileUpload={handleCsvFileUpload}
              isFetchingBucket={isFetchingBucket}
              handleFetchBucketReviews={handleFetchBucketReviews}
              isFetchingLive={isFetchingLive}
              handleFetchLiveReviews={handleFetchLiveReviews}
              isBatchGenerating={isBatchGenerating}
              batchProgress={batchProgress}
              handleBatchGenerate={handleBatchGenerate}
              syncStatus={syncStatus}
            />

            {/* Comprehensive Search & Filter Control Bar */}
            <ReviewFilterBar
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              sortBy={sortBy}
              setSortBy={setSortBy}
              ratingFilter={ratingFilter}
              setRatingFilter={setRatingFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              versionFilter={versionFilter}
              setVersionFilter={setVersionFilter}
              availableVersions={availableVersions}
              hasActiveFilters={hasActiveFilters}
              resetFilters={resetFilters}
              reviewsCount={filteredReviews.length}
              totalReviewsCount={reviews.length}
              handleCleanDuplicates={handleCleanDuplicates}
            />

            {/* Review Feed */}
            <ReviewFeed
              filteredReviews={filteredReviews}
              patchNotes={patchNotes}
              apiKey={config.geminiApiKey}
              model={config.geminiModel}
              replyTone={config.replyTone}
              customSystemPrompt={config.customSystemPrompt}
              onUpdateReply={handleUpdateReply}
              onPushReply={handlePushReply}
              onShowToast={showToast}
            />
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
