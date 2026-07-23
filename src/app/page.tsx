'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Sparkles, 
  MessageSquare, 
  FileText, 
  Settings, 
  Search,
  RotateCcw,
  SlidersHorizontal
} from 'lucide-react';

import { Review, ReleasePatchNote, PlayStoreConfig } from '@/types/playstore';
import { INITIAL_PATCH_NOTES } from '@/data/mockData';
import { ReviewCard } from '@/components/ReviewCard';
import { PatchNotesManager } from '@/components/PatchNotesManager';
import { SettingsTab } from '@/components/SettingsTab';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';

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
      const saved = localStorage.getItem('playstore_ai_patchnotes');
      if (saved) {
        try {
          setPatchNotes(JSON.parse(saved));
        } catch (e) {
          console.error('Failed to parse saved patch notes:', e);
        }
      }
    }
  }, []);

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
      packageName: 'com.playstore.aireview.app',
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
  const handleUpdateReply = (reviewId: string, replyText: string, status: Review['status'], modelName?: string) => {
    setReviews(prev =>
      prev.map(r => {
        if (r.id === reviewId) {
          return {
            ...r,
            status,
            aiReply: {
              text: replyText,
              generatedAt: new Date().toISOString(),
              model: modelName || config.geminiModel || (config.geminiApiKey ? 'gemini-2.0-flash' : 'smart-fallback-engine')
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
          maxResults: 100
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
        setReviews(data.reviews);
        showToast(`Successfully fetched ${data.reviews.length} live reviews from Google Play Store!`);
      } else {
        showToast('No new reviews returned for this package.');
      }
    } catch (err: any) {
      showToast('Error connecting to live fetch API');
    } finally {
      setIsFetchingLive(false);
    }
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
        setReviews(prev =>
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

  // Batch generate missing replies
  const handleBatchGenerate = async () => {
    const pendingReviews = reviews.filter(r => !r.aiReply && r.status !== 'REPLIED');
    if (pendingReviews.length === 0) {
      showToast('All reviews already have AI draft responses!');
      return;
    }

    showToast(`Generating AI replies for ${pendingReviews.length} reviews...`);

    for (const review of pendingReviews) {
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
            apiKey: config.geminiApiKey
          })
        });

        const data = await res.json();
        if (data.success && data.replyText) {
          handleUpdateReply(review.id, data.replyText, 'PENDING');
        }
      } catch (err) {
        console.error('Batch generation error:', err);
      }
    }

    showToast('Batch AI responses generated!');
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

                <Button size="sm" variant="secondary" onClick={handleBatchGenerate} className="gap-2 text-xs font-medium">
                  <Sparkles className="w-3.5 h-3.5" /> Batch Reply
                </Button>
              </div>
            </div>

            {/* Comprehensive Search & Filter Control Bar */}
            <div className="bg-muted/30 border border-border/80 p-3.5 rounded-2xl space-y-3">
              {/* Search & Sort Row */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {/* Search Bar */}
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search reviews by keyword, author, or device model..."
                    className="pl-8 h-8 text-xs bg-background/60"
                  />
                </div>

                {/* Sort dropdown */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground font-medium shrink-0 flex items-center gap-1">
                    <SlidersHorizontal className="w-3 h-3" /> Sort:
                  </span>
                  <Select value={sortBy} onValueChange={(val: any) => val && setSortBy(val)}>
                    <SelectTrigger className="w-[140px] h-8 text-xs bg-background/60">
                      <SelectValue placeholder="Sort Order" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NEWEST">Newest First</SelectItem>
                      <SelectItem value="OLDEST">Oldest First</SelectItem>
                      <SelectItem value="RATING_LOW">Lowest Rating</SelectItem>
                      <SelectItem value="RATING_HIGH">Highest Rating</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Filter Badges & Selects Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Rating Filter */}
                  <Select value={ratingFilter} onValueChange={(val) => val && setRatingFilter(val)}>
                    <SelectTrigger className="w-[125px] h-7 text-xs bg-background/60">
                      <SelectValue placeholder="All Ratings" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Ratings</SelectItem>
                      <SelectItem value="1">1 Star ⭐</SelectItem>
                      <SelectItem value="2">2 Stars ⭐⭐</SelectItem>
                      <SelectItem value="3">3 Stars ⭐⭐⭐</SelectItem>
                      <SelectItem value="4">4 Stars ⭐⭐⭐⭐</SelectItem>
                      <SelectItem value="5">5 Stars ⭐⭐⭐⭐⭐</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Status Filter */}
                  <Select value={statusFilter} onValueChange={(val) => val && setStatusFilter(val)}>
                    <SelectTrigger className="w-[135px] h-7 text-xs bg-background/60">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Statuses</SelectItem>
                      <SelectItem value="PENDING">Pending Reply</SelectItem>
                      <SelectItem value="REPLIED">Pushed to Store</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* App Version Filter */}
                  {availableVersions.length > 0 && (
                    <Select value={versionFilter} onValueChange={(val) => val && setVersionFilter(val)}>
                      <SelectTrigger className="w-[130px] h-7 text-xs bg-background/60">
                        <SelectValue placeholder="All Versions" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Versions</SelectItem>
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
                      className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Filters
                    </Button>
                  )}
                </div>

                <div className="text-[11px] text-muted-foreground font-mono">
                  Showing {filteredReviews.length} of {reviews.length} reviews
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
                    onUpdateReply={handleUpdateReply}
                    onPushReply={handlePushReply}
                  />
                ))
              ) : (
                <div className="py-16 text-center text-muted-foreground text-xs bg-muted/20 border border-border/60 rounded-2xl flex flex-col items-center justify-center gap-2">
                  <MessageSquare className="w-8 h-8 text-muted-foreground/50" />
                  <p className="font-semibold text-foreground text-sm">No Live Reviews Fetched</p>
                  <p className="max-w-md text-xs text-muted-foreground">
                    Configure your Service Account credentials in <span className="font-medium text-foreground underline cursor-pointer" onClick={() => setActiveTab('settings')}>Settings</span> and click <span className="font-medium text-foreground">Fetch Live Reviews</span> to load your app's real Play Store reviews.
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
