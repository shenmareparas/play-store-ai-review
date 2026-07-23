'use client';
import React, { useState } from 'react';
import { Star, Sparkles, Send, CheckCircle2, Edit3, RefreshCw, MessageSquare, Languages } from 'lucide-react';
import { Review, ReleasePatchNote } from '@/types/playstore';
import { MetadataCard } from './MetadataCard';
import { getReadableLanguageName } from '@/lib/languageUtils';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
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

  return (
    <Card className="transition-all duration-200 hover:border-border/80">
      <CardHeader className="p-5 pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {review.authorAvatar ? (
              <img src={review.authorAvatar} alt={review.authorName} className="w-9 h-9 rounded-full border border-border object-cover" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-muted border border-border flex items-center justify-center font-medium text-xs text-foreground">
                {review.authorName.charAt(0)}
              </div>
            )}
            <div>
              <h4 className="font-medium text-foreground text-sm tracking-tight">
                {review.authorName}
              </h4>
              <div className="flex items-center gap-2.5 mt-0.5">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-muted'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-muted-foreground font-mono">
                  {new Date(review.reviewDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </div>
          </div>

          <div>
            {review.status === 'REPLIED' && (
              <Badge variant="outline" className="gap-1.5 bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" /> Pushed to Store
              </Badge>
            )}
            {review.status === 'APPROVED' && (
              <Badge variant="secondary">
                Approved
              </Badge>
            )}
            {review.status === 'PENDING' && (
              <Badge variant="outline" className="text-muted-foreground">
                Pending
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-5 py-2 flex flex-col gap-4">
        <div className="space-y-2.5">
          <p className="text-foreground text-sm leading-relaxed font-normal">
            "{review.reviewText}"
          </p>

          {review.translatedText && (
            <div className="bg-gradient-to-r from-sky-500/10 via-indigo-500/10 to-transparent border border-sky-500/20 rounded-xl p-3 text-xs flex flex-col gap-1.5 shadow-sm">
              <div className="flex items-center justify-between">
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

        <MetadataCard metadata={review.metadata} />

        {/* AI Reply Card Box */}
        <div className="bg-muted/40 border border-border/60 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs font-semibold text-foreground">
                AI Response
              </span>
              <Badge variant="outline" className="text-[10px] font-mono bg-background/50 border-border text-sky-400">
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
              <RefreshCw className="w-5 h-5 animate-spin" />
              <span>Formulating contextual response...</span>
            </div>
          ) : draftReply || isEditing ? (
            <div className="flex flex-col gap-3">
              {isEditing ? (
                <Textarea
                  value={draftReply}
                  onChange={(e) => setDraftReply(e.target.value)}
                  rows={3}
                  className="text-sm font-normal"
                />
              ) : (
                <p className="text-sm text-foreground leading-relaxed bg-background/60 border border-border/40 p-3 rounded-lg font-normal">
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
                    className="h-8 gap-2 text-xs font-medium"
                  >
                    {isPushing ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Pushing...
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
            <div className="py-3 text-center text-xs text-muted-foreground flex flex-col items-center gap-1">
              <MessageSquare className="w-4 h-4 text-muted-foreground/60" />
              <span>Click "Generate AI Reply" to create a contextual response.</span>
            </div>
          )}
        </div>
      </CardContent>

      {review.pushedReply && (
        <CardFooter className="px-5 py-2.5 bg-muted/20 text-xs text-emerald-400 font-mono gap-2 border-t border-border/40">
          <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Pushed to Play Store on {new Date(review.pushedReply.pushedAt).toLocaleString('en-US')}</span>
        </CardFooter>
      )}
    </Card>
  );
};
