'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface InstructAiPanelProps {
  customInstruction: string;
  setCustomInstruction: (val: string) => void;
  generateAIReply: (overrideInstruction?: string) => Promise<void>;
  isGenerating: boolean;
}

const PRESETS = [
  "Ask for crash log & email support",
  "Mention fix coming in next build",
  "Apologize & offer promo code",
  "Ask user to re-rate if issue resolved"
];

export const InstructAiPanel: React.FC<InstructAiPanelProps> = ({
  customInstruction,
  setCustomInstruction,
  generateAIReply,
  isGenerating
}) => {
  return (
    <div className="bg-purple-500/10 border border-purple-500/30 p-3 rounded-xl space-y-2.5 animate-in fade-in duration-200">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-purple-300 flex items-center gap-1.5 font-mono">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Targeted Developer Directions ("Instruct AI")
        </span>
        <span className="text-[10px] text-muted-foreground font-mono">Specify custom reply directions</span>
      </div>

      <Input
        type="text"
        value={customInstruction}
        onChange={(e) => setCustomInstruction(e.target.value)}
        placeholder='e.g. "Tell user we fixed this in v1.3", "Ask for crash log via support email", "Apologize & offer promo code"'
        className="h-8 text-xs font-normal bg-background/90 border-purple-500/30"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && customInstruction.trim()) {
            e.preventDefault();
            generateAIReply();
          }
        }}
      />

      {/* Quick Preset Instruction Chips */}
      <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
        <span className="text-[10px] text-muted-foreground font-medium">Quick Presets:</span>
        {PRESETS.map((preset) => (
          <button
            type="button"
            key={preset}
            onClick={() => {
              setCustomInstruction(preset);
              generateAIReply(preset);
            }}
            className="px-2 py-0.5 text-[10px] rounded-md bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 transition-colors duration-200 cursor-pointer font-sans"
          >
            + {preset}
          </button>
        ))}
      </div>

      <div className="flex justify-end pt-1">
        <Button
          size="sm"
          onClick={() => generateAIReply()}
          disabled={isGenerating || !customInstruction.trim()}
          className="h-7 px-3 text-xs gap-1.5 bg-purple-600 hover:bg-purple-700 text-white font-medium shadow-xs"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isGenerating ? 'Regenerating...' : 'Regenerate with Instruction'}
        </Button>
      </div>
    </div>
  );
};
