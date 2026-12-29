import { useState, type Dispatch, type SetStateAction } from "react";
import type { ReleasePatchNote } from "@/types/play-store";
import { ReleaseNotesManager } from "./release-notes-manager";
type ReleasePanelProps = {
  notes: ReleasePatchNote[];
  setNotes: Dispatch<SetStateAction<ReleasePatchNote[]>>;
  fetchNotes: () => void;
  isFetching: boolean;
};
export function ReleasePanel({
  notes,
  setNotes,
  fetchNotes,
  isFetching,
}: ReleasePanelProps) {
  const [query, setQuery] = useState("");
  const [compare, setComparison] = useState<string[]>([]);
  const comparedIds = new Set(compare.filter(Boolean));
  return (
    <>
      <input
        className="control mb-4"
        aria-label="Search releases"
        placeholder="Search releases"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {notes.length >= 2 && (
        <div className="row mb-4">
          Compare versions
          {[0, 1].map((i) => (
            <select
              className="control"
              aria-label={"Version " + (i + 1)}
              key={i}
              value={compare[i] || ""}
              onChange={(e) => {
                const next = [...compare];
                next[i] = e.target.value;
                setComparison(next);
              }}
            >
              <option value="">Choose release</option>
              {notes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.versionName} ({n.versionCode})
                </option>
              ))}
            </select>
          ))}
          <button onClick={() => setComparison([])}>Clear</button>
        </div>
      )}
      <ReleaseNotesManager
        patchNotes={notes.filter((n) =>
          comparedIds.size
            ? comparedIds.has(n.id)
            : JSON.stringify(n).toLowerCase().includes(query.toLowerCase()),
        )}
        onAddPatchNote={(note) =>
          setNotes((old) => [note, ...old.filter((n) => n.id !== note.id)])
        }
        onDeletePatchNote={(id) =>
          setNotes((old) => old.filter((n) => n.id !== id))
        }
        onFetchLivePatchNotes={fetchNotes}
        isFetchingPatchNotes={isFetching}
      />
    </>
  );
}
