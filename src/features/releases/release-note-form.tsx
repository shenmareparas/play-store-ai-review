import React, { useState } from "react";
import type { ReleasePatchNote } from "@/types/play-store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function ReleaseNoteForm({
  editing,
  onSave,
  onClose,
}: {
  editing?: ReleasePatchNote;
  onSave: (note: ReleasePatchNote) => void;
  onClose: () => void;
}) {
  const [versionName, setVersionName] = useState(editing?.versionName ?? "");
  const [versionCode, setVersionCode] = useState(editing?.versionCode ?? 4);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [highlights, setHighlights] = useState(
    () => editing?.highlights.join("\n") ?? "",
  );
  const [bugFixes, setBugFixes] = useState(
    () => editing?.bugFixes.join("\n") ?? "",
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionName || !title) return;

    const newNote: ReleasePatchNote = {
      id: editing?.id ?? `patch-v${versionName}-${Date.now()}`,
      versionName,
      versionCode: Number(versionCode),
      excluded: editing?.excluded,
      releaseDate:
        editing?.releaseDate ?? new Date().toISOString().split("T")[0],
      title,
      highlights: highlights.split("\n").filter(Boolean),
      bugFixes: bugFixes.split("\n").filter(Boolean),
      knownIssues: editing?.knownIssues ?? [],
      status: editing?.status ?? "CURRENT",
    };

    onSave(newNote);
    onClose();
  };
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg p-6 shadow-2xl flex flex-col gap-4">
        <h3 className="text-base font-semibold text-foreground">
          {editing ? "Edit release notes" : "Add release notes"}
        </h3>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="patch-version-name"
                className="text-muted-foreground block mb-1 font-medium"
              >
                Version Name
              </label>
              <Input
                id="patch-version-name"
                type="text"
                required
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
                placeholder="1.0.3"
              />
            </div>
            <div>
              <label
                htmlFor="patch-version-code"
                className="text-muted-foreground block mb-1 font-medium"
              >
                Version Code
              </label>
              <Input
                id="patch-version-code"
                type="number"
                required
                value={versionCode}
                onChange={(e) => setVersionCode(Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="patch-title"
              className="text-muted-foreground block mb-1 font-medium"
            >
              Patch Title
            </label>
            <Input
              id="patch-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="v1.0.3 Stability Patch"
            />
          </div>

          <div>
            <label
              htmlFor="patch-highlights"
              className="text-muted-foreground block mb-1 font-medium"
            >
              Highlights (1 per line)
            </label>
            <Textarea
              id="patch-highlights"
              rows={2}
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              placeholder="Added support for new Redmi devices..."
            />
          </div>

          <div>
            <label
              htmlFor="patch-bug-fixes"
              className="text-muted-foreground block mb-1 font-medium"
            >
              Bug Fixes (1 per line)
            </label>
            <Textarea
              id="patch-bug-fixes"
              rows={3}
              value={bugFixes}
              onChange={(e) => setBugFixes(e.target.value)}
              placeholder="Fixed battery drain on Redmi Note 14..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save Patch Note</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
