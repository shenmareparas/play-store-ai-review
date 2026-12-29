"use client";
import React, { useState } from "react";
import { FileText, Plus, Trash2, Calendar } from "lucide-react";
import { ReleasePatchNote } from "@/types/play-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ReleaseNoteForm } from "./release-note-form";
interface ReleaseNotesManagerProps {
  patchNotes: ReleasePatchNote[];
  onAddPatchNote: (note: ReleasePatchNote) => void;
  onDeletePatchNote: (id: string) => void;
  onFetchLivePatchNotes?: () => void;
  isFetchingPatchNotes?: boolean;
}

export const ReleaseNotesManager: React.FC<ReleaseNotesManagerProps> = ({
  patchNotes,
  onAddPatchNote,
  onDeletePatchNote,
  onFetchLivePatchNotes,
  isFetchingPatchNotes = false,
}) => {
  const [editing, setEditing] = useState<ReleasePatchNote>();
  const [isEditorOpen, setEditorOpen] = useState(false);
  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-muted-foreground" />
            App Patch Notes & Release Context
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Gemini AI incorporates these release notes as background context to
            accurately inform users about fixes & features.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onFetchLivePatchNotes && (
            <Button
              onClick={onFetchLivePatchNotes}
              disabled={isFetchingPatchNotes}
              size="sm"
              className="gap-2 text-xs bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <FileText className="w-3.5 h-3.5" />
              {isFetchingPatchNotes
                ? "Fetching Notes..."
                : "Fetch Live Release Notes"}
            </Button>
          )}
          <Button
            onClick={() => {
              setEditing(undefined);
              setEditorOpen(true);
            }}
            size="sm"
            variant="outline"
            className="gap-2 text-xs"
          >
            <Plus className="w-4 h-4" /> Add Release Note
          </Button>
        </div>
      </div>

      {/* Patch Notes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {patchNotes.length > 0 ? (
          patchNotes.map((note) => (
            <Card
              key={note.id}
              className="transition-colors hover:border-border/80"
            >
              <CardHeader className="p-5 pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="font-mono text-[11px]"
                      >
                        v{note.versionName} ({note.versionCode})
                      </Badge>
                      {note.status === "CURRENT" && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] text-success bg-success/10 border-success/20"
                        >
                          Current Release
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="font-medium text-foreground mt-2 text-sm">
                      {note.title}
                    </CardTitle>
                  </div>
                  <label className="text-xs">
                    <input
                      type="checkbox"
                      checked={!note.excluded}
                      onChange={() =>
                        onAddPatchNote({ ...note, excluded: !note.excluded })
                      }
                    />{" "}
                    AI context
                  </label>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditing(note);
                      setEditorOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      confirm("Delete this release?") &&
                      onDeletePatchNote(note.id)
                    }
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    title="Delete Patch Note"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="px-5 pb-5 flex flex-col gap-3">
                <div className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
                  <Calendar className="w-3.5 h-3.5" /> {note.releaseDate}
                </div>

                {note.highlights.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
                      Highlights
                    </span>
                    <ul className="list-disc list-inside text-xs text-foreground space-y-0.5 font-normal">
                      {note.highlights.map((h, idx) => (
                        <li key={`${note.id}-hl-${idx}`}>{h}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {note.bugFixes.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
                      Bug Fixes
                    </span>
                    <ul className="list-disc list-inside text-xs text-foreground space-y-0.5 font-normal">
                      {note.bugFixes.map((b, idx) => (
                        <li key={`${note.id}-bf-${idx}`}>{b}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-16 text-center text-muted-foreground text-xs bg-muted/20 border border-border/60 rounded-2xl flex flex-col items-center justify-center gap-2">
            <FileText className="w-8 h-8 text-muted-foreground/50" />
            <p className="font-semibold text-foreground text-sm">
              No Release Notes Added
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              Click{" "}
              <span className="font-medium text-foreground">
                Fetch Live Release Notes
              </span>{" "}
              to pull official changelogs from Google Play Console, or click{" "}
              <span className="font-medium text-foreground">
                Add Release Note
              </span>{" "}
              to manually add version context.
            </p>
          </div>
        )}
      </div>

      {isEditorOpen && (
        <ReleaseNoteForm
          editing={editing}
          onSave={onAddPatchNote}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  );
};
