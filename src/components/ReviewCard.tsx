'use client';

import React, { useState } from 'react';
import { 
  Star, 
  Sparkles, 
  Send, 
  CheckCircle2, 
  Edit3, 
  RefreshCw, 
  MessageSquare, 
  Languages,
  Clock,
  UserCheck
} from 'lucide-react';
import { Review, ReleasePatchNote } from '@/types/playstore';
import { MetadataCard } from './MetadataCard';
import { getReadableLanguageName } from '@/lib/languageUtils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';

interface ReviewCardProps {
  review: Review;
  patchNotes: ReleasePatchNote[];
  apiKey?: string;
  model?: string;
  replyTone?: string;
  onUpdateReply: (reviewId: string, replyText: string, status: Review['status'], modelName?: string) => void;
  onPushReply: (reviewId: string, replyText: string) => Promise<void>;
}

export const ReviewCard: React.FC<ReviewCardProps> = ({
  review,
  patchNotes,
  apiKey,
  model = 'gemini-2.0-flash',
  replyTone = 'Empathetic & Friendly',
  onUpdateReply,
  onPushReply
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftReply, setDraftReply] = useState(review.aiReply?.text || '');

  const generateAIReply = async () => {
    setIsGenerating(true);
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
          replyTone,
          apiKey,
          model
        })
      });

      const data = await res.json();
      if (data.success && data.replyText) {
        setDraftReply(data.replyText);
        onUpdateReply(review.id, data.replyText, 'PENDING', data.model || model);
        setIsEditing(false);
      }
    } catch (err) {
      console.error('Failed to generate reply:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePush = async () => {
    if (!draftReply.trim()) return;
    setIsPushing(true);
    try {
      await onPushReply(review.id, draftReply);
    } finally {
      setIsPushing(false);
    }
  };

  const formattedDate = new Date(review.reviewDate).toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <Card className="overflow-hidden border border-border/70 bg-card hover:border-border hover:shadow-lg transition-all duration-300 rounded-2xl">
      {/* Accent Header Bar for Star Rating */}
      <div className="p-5 pb-4 space-y-4">
        {/* Author Header & Status */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {review.authorAvatar ? (
              <img 
                src={review.authorAvatar} 
                alt={review.authorName} 
                className="w-10 h-10 rounded-full border-2 border-primary/20 object-cover shadow-sm" 
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center font-semibold text-sm text-primary shadow-xs">
                {review.authorName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-foreground text-sm tracking-tight">
                  {review.authorName}
                </h4>
              </div>
              
              <div className="flex items-center gap-2.5 mt-1">
                {/* Star rating pill */}
                <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3 h-3 ${
                          star <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-bold text-amber-500 font-mono ml-0.5">
                    {review.rating}.0
                  </span>
                </div>

                <span className="text-[11px] text-muted-foreground font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3 text-muted-foreground/70" />
                  {formattedDate}
                </span>
              </div>
            </div>
          </div>

          {/* Status Badge */}
          <div className="shrink-0">
            {review.status === 'REPLIED' && (
              <Badge variant="outline" className="gap-1.5 bg-emerald-500/15 text-emerald-400 border-emerald-500/30 px-3 py-1 font-medium text-xs">
                <CheckCircle2 className="w-3.5 h-3.5" /> Pushed to Store
              </Badge>
            )}
            {review.status === 'APPROVED' && (
              <Badge variant="secondary" className="gap-1 px-3 py-1 text-xs font-medium">
                <UserCheck className="w-3.5 h-3.5" /> Approved
              </Badge>
            )}
            {review.status === 'PENDING' && (
              <Badge variant="outline" className="text-muted-foreground bg-muted/30 px-3 py-1 text-xs font-medium">
                Pending Reply
              </Badge>
            )}
          </div>
        </div>

        {/* Review Text */}
        <div className="space-y-3 pt-1">
          <p className="text-foreground text-sm leading-relaxed font-normal bg-muted/20 p-3.5 rounded-xl border border-border/40">
            "{review.reviewText}"
          </p>

          {/* Auto-Translated Review Banner */}
          {review.translatedText && (
            <div className="bg-gradient-to-r from-sky-500/10 via-indigo-500/10 to-transparent border border-sky-500/20 rounded-xl p-3 text-xs flex flex-col gap-1.5 shadow-xs">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="font-semibold text-xs text-sky-400 flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-sky-400" /> Auto-Translated Review
                </span>

                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px] font-mono bg-background/50 border-sky-500/30 text-muted-foreground">
                    Original: {getReadableLanguageName(review.originalLanguage || review.metadata.deviceLanguage)}
                  </Badge>
                  <span className="text-muted-foreground text-[10px]">→</span>
                  <Badge variant="secondary" className="text-[10px] font-mono bg-sky-500/20 text-sky-300 border-sky-500/30">
                    Translated to: English
                  </Badge>
                </div>
              </div>
              <p className="italic text-foreground/90 font-normal leading-relaxed text-xs">
                "{review.translatedText}"
              </p>
            </div>
          )}
        </div>

        {/* Device & Environment Metadata Chips */}
        <MetadataCard metadata={review.metadata} />
      </div>

      {/* AI Reply / Draft Section */}
      <CardContent className="p-5 pt-0 space-y-4">
        {/* Existing Pushed Developer Reply Box */}
        {review.pushedReply && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-foreground flex flex-col gap-2 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-[11px] font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>Live Developer Reply on Play Store</span>
              </div>
              <span className="text-[10px] text-muted-foreground font-mono">
                {new Date(review.pushedReply.pushedAt).toLocaleString('en-US')}
              </span>
            </div>
            <p className="text-xs text-foreground/90 font-normal leading-relaxed bg-background/50 border border-emerald-500/20 p-3 rounded-xl italic">
              "{typeof review.pushedReply.text === 'string' ? review.pushedReply.text : (review.pushedReply.text as any)?.text || JSON.stringify(review.pushedReply.text)}"
            </p>
          </div>
        )}

        <div className="bg-gradient-to-b from-muted/50 to-muted/20 border border-border/70 rounded-2xl p-4 flex flex-col gap-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              </div>
              <span className="text-xs font-semibold text-foreground">
                AI Response Generator
              </span>
              <Badge variant="outline" className="text-[10px] font-mono bg-background/60 border-border text-sky-400">
                {review.aiReply?.model || model}
              </Badge>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={generateAIReply}
              disabled={isGenerating}
              className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
              {isGenerating ? 'Generating...' : draftReply ? 'Regenerate' : 'Generate AI Reply'}
            </Button>
          </div>

          {isGenerating ? (
            <div className="py-6 flex flex-col items-center justify-center gap-2 text-muted-foreground text-xs">
              <RefreshCw className="w-5 h-5 animate-spin text-sky-400" />
              <span className="font-medium text-foreground">Formulating contextual response...</span>
              <span className="text-[11px] text-muted-foreground">Incorporating release notes & device context</span>
            </div>
          ) : draftReply || isEditing ? (
            <div className="flex flex-col gap-3">
              {isEditing ? (
                <Textarea
                  value={draftReply}
                  onChange={(e) => setDraftReply(e.target.value)}
                  rows={3}
                  className="text-sm font-normal bg-background"
                />
              ) : (
                <p className="text-sm text-foreground leading-relaxed bg-background/80 border border-border/60 p-3.5 rounded-xl font-normal shadow-xs">
                  {draftReply}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(!isEditing)}
                  className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {isEditing ? 'Save Edit' : 'Edit Response'}
                </Button>

                {review.status !== 'REPLIED' && (
                  <Button
                    size="sm"
                    onClick={handlePush}
                    disabled={isPushing || !draftReply.trim()}
                    className="h-8 gap-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                  >
                    {isPushing ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Pushing to Console...
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" /> Direct Push to Play Store
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="py-4 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-1.5 border border-dashed border-border/60 rounded-xl bg-background/30">
              <MessageSquare className="w-4 h-4 text-muted-foreground/60" />
              <span className="font-medium text-foreground">No reply drafted yet</span>
              <span className="text-[11px] text-muted-foreground">Click "Generate AI Reply" to build a customized response based on patch notes.</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
