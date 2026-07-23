'use client';

import React from 'react';
import { Sparkles, MessageSquare, FileText, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/ThemeToggle';

interface NavigationHeaderProps {
  activeTab: 'reviews' | 'patchnotes' | 'settings';
  setActiveTab: (tab: 'reviews' | 'patchnotes' | 'settings') => void;
  pendingCount: number;
  patchNotesCount: number;
  isMounted: boolean;
}

export const NavigationHeader: React.FC<NavigationHeaderProps> = ({
  activeTab,
  setActiveTab,
  pendingCount,
  patchNotesCount,
  isMounted
}) => {
  return (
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
              Patch Notes ({isMounted ? patchNotesCount : 0})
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
  );
};
