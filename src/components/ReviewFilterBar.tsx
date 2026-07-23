'use client';

import React from 'react';
import { Search, SlidersHorizontal, Filter, RotateCcw, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface ReviewFilterBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  sortBy: 'NEWEST' | 'OLDEST' | 'RATING_LOW' | 'RATING_HIGH';
  setSortBy: (sort: 'NEWEST' | 'OLDEST' | 'RATING_LOW' | 'RATING_HIGH') => void;
  ratingFilter: string;
  setRatingFilter: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  versionFilter: string;
  setVersionFilter: (val: string) => void;
  availableVersions: string[];
  hasActiveFilters: boolean;
  resetFilters: () => void;
  reviewsCount: number;
  totalReviewsCount: number;
  handleCleanDuplicates: () => void;
}

export const ReviewFilterBar: React.FC<ReviewFilterBarProps> = ({
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  ratingFilter,
  setRatingFilter,
  statusFilter,
  setStatusFilter,
  versionFilter,
  setVersionFilter,
  availableVersions,
  hasActiveFilters,
  resetFilters,
  reviewsCount,
  totalReviewsCount,
  handleCleanDuplicates
}) => {
  return (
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
          {totalReviewsCount > 1 && (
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
            Showing {reviewsCount} of {totalReviewsCount} reviews
          </Badge>
        </div>
      </div>
    </div>
  );
};
