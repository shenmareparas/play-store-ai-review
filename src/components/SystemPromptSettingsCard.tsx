"use client";

import React, { useRef, useState } from "react";
import {
  Sparkles,
  Terminal,
  RotateCcw,
  FileText,
  Plus,
  Check,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const DEFAULT_PROMPT = `You are a professional Mobile App Support & Developer Relations representative responding to Google Play Store reviews for our Android Application.

CONTEXT & USER DETAILS:
- User Name: {{authorName}}
- User Rating: {{rating}} out of 5 Stars
- User Review Content: "{{reviewText}}"

USER DEVICE & ENVIRONMENT SPECIFICATIONS:
- Device Model: {{deviceName}}
- Device Language: {{deviceLanguage}}
- Installed App Version Name: {{appVersionName}}
- Installed App Version Code: {{appVersionCode}}
- Latest Release App Version: {{latestAppVersionName}}
- Android Operating System Version: {{androidVersion}}

RECENT APP RELEASE NOTES & BUG FIX HISTORY:
{{activePatchNotesText}}

INSTRUCTIONS FOR GENERATING THE RESPONSE:
1. Desired Tone: {{replyTone}}.
2. Salutation / Name Greeting: If {{authorName}} is a specific personal name, address them politely (e.g. "Hi {{authorName}},"). However, if {{authorName}} is "Google Play User", empty, or generic/unknown, greet generally (e.g. "Hi,", "Hello,", or "Thank you for your feedback,") — NEVER say "Hi Google Play User" or include the phrase "Google Play User" anywhere in the response text.
3. Do NOT mention specific device names (e.g. Redmi, Galaxy, Pixel), device models, Android OS versions, app version numbers, or build numbers in the response text.
4. Keep the reply concise, professional, warm, and helpful (typically 2-4 sentences max, ideal for Play Store developer reply limits).
5. Do NOT include markdown headers or bullet points; write in natural paragraph text for a Play Store response.
6. If the user reports bugs, lag, or performance issues while running an older app version than the latest available release in patch notes, explicitly advise them to update their app to the latest release on Google Play.

Generate the developer response now:`;

const PLACEHOLDERS = [
  { name: "{{authorName}}", desc: "Reviewer name" },
  { name: "{{rating}}", desc: "Star rating (1-5)" },
  { name: "{{reviewText}}", desc: "Review text body" },
  { name: "{{replyTone}}", desc: "Selected reply tone" },
  { name: "{{deviceName}}", desc: "Device model" },
  { name: "{{deviceLanguage}}", desc: "Device language" },
  { name: "{{appVersionName}}", desc: "User app version" },
  { name: "{{appVersionCode}}", desc: "User build code" },
  { name: "{{latestAppVersionName}}", desc: "Latest release version" },
  { name: "{{latestAppVersionCode}}", desc: "Latest build code" },
  { name: "{{androidVersion}}", desc: "Android OS / SDK" },
  { name: "{{activePatchNotesText}}", desc: "Changelogs & fixes" },
];

interface SystemPromptSettingsCardProps {
  customPromptInput: string;
  setCustomPromptInput: React.Dispatch<React.SetStateAction<string>>;
  savedSuccess: boolean;
}

export const SystemPromptSettingsCard: React.FC<
  SystemPromptSettingsCardProps
> = ({ customPromptInput, setCustomPromptInput, savedSuccess }) => {
  const [insertedNotice, setInsertedNotice] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleInsertPlaceholder = (placeholderTag: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setCustomPromptInput((prev) =>
        prev ? `${prev} ${placeholderTag}` : placeholderTag,
      );
      setInsertedNotice(`Inserted ${placeholderTag}`);
      setTimeout(() => setInsertedNotice(null), 2500);
      return;
    }

    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const text = customPromptInput;
    const before = text.substring(0, start);
    const after = text.substring(end);
    const updated = `${before}${placeholderTag}${after}`;

    setCustomPromptInput(updated);
    setInsertedNotice(`Inserted ${placeholderTag}`);
    setTimeout(() => setInsertedNotice(null), 2500);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + placeholderTag.length,
        start + placeholderTag.length,
      );
    }, 0);
  };

  return (
    <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-md hover:border-border transition-colors duration-300 overflow-hidden shadow-xs">
      <div className="p-4 sm:p-5 bg-muted/30 border-b border-border/40 flex items-center gap-3.5">
        <div className="shrink-0 p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-foreground tracking-tight">
            Gemini AI System Prompt Configuration
          </h3>
          <p className="text-xs text-muted-foreground">
            Customize the instruction prompt sent to Gemini for review
            responses, or set via{" "}
            <code className="font-mono text-[11px] bg-muted px-1 rounded">
              GEMINI_SYSTEM_PROMPT
            </code>{" "}
            in .env.local.
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <label
                htmlFor="system-prompt-textarea"
                className="text-xs font-semibold text-foreground flex items-center gap-1.5 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 text-amber-400" />
                AI System Prompt
              </label>

              {insertedNotice && (
                <span className="text-[11px] text-emerald-400 font-mono font-medium animate-in fade-in slide-in-from-left-2 duration-200">
                  ✓ {insertedNotice}
                </span>
              )}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setCustomPromptInput(DEFAULT_PROMPT)}
              className="h-6 px-2 text-[11px] text-muted-foreground hover:text-amber-400 gap-1 font-medium"
            >
              <RotateCcw className="w-3 h-3 text-amber-400" /> Reset to Default
              Prompt
            </Button>
          </div>

          <textarea
            id="system-prompt-textarea"
            ref={textareaRef}
            rows={10}
            value={customPromptInput}
            onChange={(e) => setCustomPromptInput(e.target.value)}
            placeholder={DEFAULT_PROMPT}
            className="w-full font-mono text-[11px] p-4 rounded-xl bg-background/80 border border-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring leading-relaxed shadow-2xs"
          />

          {/* Interactive Click-to-Insert Placeholders Grid */}
          <div className="mt-3 p-4 rounded-2xl bg-muted/20 border border-border/50 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-sky-400" />
                Available Placeholders (Click any tag to insert at cursor
                position):
              </div>
              <span className="text-[10px] text-muted-foreground font-mono">
                {PLACEHOLDERS.length} Available Tokens
              </span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {PLACEHOLDERS.map((tag) => (
                <button
                  type="button"
                  key={tag.name}
                  onClick={() => handleInsertPlaceholder(tag.name)}
                  className="group flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 hover:border-sky-500/40 text-sky-400 hover:text-sky-300 transition-colors duration-200 shadow-2xs active:scale-95 cursor-pointer"
                  title={`Click to insert ${tag.name} into prompt`}
                >
                  <Plus className="w-3 h-3 text-sky-400 group-hover:scale-125 transition-transform" />
                  <span className="font-semibold">{tag.name}</span>
                  <span className="text-[10px] opacity-70 font-sans">
                    ({tag.desc})
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Save Actions Bar */}
        <div className="flex items-center justify-between pt-3 border-t border-border/40">
          <div className="flex items-center gap-2">
            {savedSuccess ? (
              <span className="text-xs text-emerald-400 flex items-center gap-1.5 font-medium animate-in fade-in duration-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> All
                Settings Saved & Persisted!
              </span>
            ) : (
              <span className="text-[11px] text-muted-foreground font-mono">
                Settings persist across sessions in browser localStorage.
              </span>
            )}
          </div>

          <Button
            type="submit"
            size="sm"
            className="h-9 px-5 gap-2 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
          >
            <Check className="w-4 h-4" />
            Save Settings
          </Button>
        </div>
      </div>
    </div>
  );
};
