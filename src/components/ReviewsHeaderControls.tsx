'use client';

import React from 'react';
import { Upload, HelpCircle, FileText, CloudDownload, Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface ReviewsHeaderControlsProps {
  handleCsvFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  isFetchingBucket: boolean;
  handleFetchBucketReviews: () => void;
  isFetchingLive: boolean;
  handleFetchLiveReviews: () => void;
  isBatchGenerating: boolean;
  batchProgress: { current: number; total: number } | null;
  handleBatchGenerate: () => void;
  syncStatus: string;
}

export const ReviewsHeaderControls: React.FC<ReviewsHeaderControlsProps> = ({
  handleCsvFileUpload,
  isFetchingBucket,
  handleFetchBucketReviews,
  isFetchingLive,
  handleFetchLiveReviews,
  isBatchGenerating,
  batchProgress,
  handleBatchGenerate,
  syncStatus
}) => {
  return (
    <>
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
            <div className="bg-gradient-to-r from-sky-500 via-blue-400 to-indigo-500 h-full rounded-full animate-pulse w-full transition-transform duration-500" />
          </div>
        </div>
      )}
    </>
  );
};
