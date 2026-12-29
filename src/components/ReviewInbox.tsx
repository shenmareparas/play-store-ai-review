import { useMemo, useDeferredValue, useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  Send,
  Sparkles,
  Search,
} from "lucide-react";
import { Review, PlayStoreConfig, ReleasePatchNote } from "@/types/playstore";
import { request } from "@/hooks/useWorkspace";

export const draft = (r: Review) =>
  r.draft ?? r.aiReply?.text ?? r.pushedReply?.text ?? "";
export function matches(r: Review, v: string) {
  const pending = r.status === "PENDING" || r.status === "APPROVED";
  switch (v) {
    case "Unanswered":
      return pending;
    case "Drafts":
      return pending && !!draft(r);
    case "Critical":
      return pending && r.rating <= 2;
    case "Published":
      return r.status === "REPLIED";
    case "Dismissed":
      return r.status === "DISMISSED";
    default:
      return true;
  }
}
type Props = {
  reviews: Review[];
  view: string;
  setView: (s: string) => void;
  config: PlayStoreConfig;
  notes: ReleasePatchNote[];
  change: (id: string, f: (r: Review) => Review) => void;
  showToast: (s: string) => void;
};
const defaults = {
  search: "",
  rating: "",
  version: "",
  language: "",
  from: "",
  to: "",
  sort: "Newest",
};
export function ReviewInbox({
  reviews,
  view,
  setView,
  config,
  notes,
  change,
  showToast,
}: Props) {
  const [f, set] = useState(defaults);
  const [selected, select] = useState<string[]>([]);
  const [id, focus] = useState("");
  const [page, paginate] = useState(0);
  const [busy, lock] = useState("");
  const [directions, instruct] = useState<Record<string, string>>({});
  const root = useRef<HTMLDivElement>(null);
  const filters = useDeferredValue(f);
  const query = filters.search.trim().toLowerCase();
  const rows = useMemo(
    () =>
      reviews
        .filter(
          (r) =>
            matches(r, view) &&
            (!filters.rating || r.rating === +filters.rating) &&
            (!filters.version ||
              r.metadata.appVersionName === filters.version) &&
            (!filters.language ||
              r.metadata.deviceLanguage === filters.language) &&
            (!filters.from || r.reviewDate.slice(0, 10) >= filters.from) &&
            (!filters.to || r.reviewDate.slice(0, 10) <= filters.to) &&
            (!query ||
              [r.authorName, r.reviewText, r.translatedText]
                .join(" ")
                .toLowerCase()
                .includes(query)),
        )
        .sort((a, b) =>
          filters.sort === "Lowest"
            ? a.rating - b.rating
            : filters.sort === "Highest"
              ? b.rating - a.rating
              : (filters.sort === "Newest" ? -1 : 1) *
                a.reviewDate.localeCompare(b.reviewDate),
        ),
    [reviews, view, filters, query],
  );
  const current = Math.max(0, Math.min(page, Math.ceil(rows.length / 40) - 1));
  const visible = rows.slice(current * 40, current * 40 + 40);
  const r = visible.find((item) => item.id === id) ?? visible[0];
  const index = current * 40 + visible.indexOf(r);
  const text = r ? draft(r) : "";
  const instruction = directions[r?.id] ?? "";
  useEffect(() => {
    const active = root.current?.querySelector(".entry[data-active=true]");
    if (id && active && root.current?.offsetWidth)
      active.scrollIntoView({ block: "nearest" });
  }, [id]);
  function move(i: number) {
    if (rows[i]) {
      paginate(Math.floor(i / 40));
      focus(rows[i].id);
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !root.current?.offsetWidth ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (e.key === "j") move(index + 1);
      if (e.key === "k") move(index - 1);
      if (e.key === "Escape") focus("");
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function filter(values: Partial<typeof f>) {
    set({ ...f, ...values });
    paginate(0);
    focus("");
    select([]);
  }
  function options(name: keyof typeof f, label: string, values: string[]) {
    return (
      <select
        className="control"
        aria-label={label}
        value={f[name]}
        onChange={(e) => filter({ [name]: e.target.value })}
      >
        {name !== "sort" && <option value="">{label}</option>}
        {Array.from(new Set(values.filter(Boolean))).map((v) => (
          <option key={v} value={v}>
            {name === "rating" ? v + " ★" : v}
          </option>
        ))}
      </select>
    );
  }
  async function generate(list: Review[], direction = "") {
    if (busy || !list.length) return;
    let failed = 0;
    lock("Drafting…");
    try {
      for (let i = 0; i < list.length; i += 4) {
        lock("Drafting " + (i + 1) + " / " + list.length);
        await Promise.all(
          list.slice(i, i + 4).map(async (item) => {
            const { reviewText, rating, authorName, metadata } = item;
            const before = draft(item);
            try {
              const data = await request("generate-reply", {
                reviewText,
                rating,
                authorName,
                metadata,
                patchNotes: notes,
                replyTone: config.replyTone,
                customSystemPrompt: config.customSystemPrompt,
                apiKey: config.geminiApiKey,
                model: config.geminiModel,
                additionalInstructions:
                  direction + (before ? "\nRevise this draft: " + before : ""),
              });
              if (!data.replyText) throw Error("No draft returned");
              change(item.id, (old) =>
                draft(old) !== before
                  ? old
                  : {
                      ...old,
                      previous: before,
                      draft: data.replyText,
                      failure: undefined,
                      aiReply: {
                        text: data.replyText,
                        translatedText: data.translatedReplyText,
                        generatedAt: new Date().toISOString(),
                        model: data.model,
                        fallbackReason: data.fallbackReason,
                      },
                    },
              );
            } catch (e) {
              failed++;
              change(item.id, (old) => ({ ...old, failure: String(e) }));
            }
          }),
        );
      }
      if (failed)
        showToast(failed + " drafts failed. Open a failed review to retry.");
      select([]);
    } finally {
      lock("");
    }
  }
  async function publish() {
    if (
      busy ||
      !text.trim() ||
      text.length > 350 ||
      !confirm(
        "Publish publicly to " +
          config.packageName +
          " for " +
          r.authorName +
          "?\n\n" +
          text,
      )
    )
      return;
    lock("Publishing…");
    try {
      const data = await request("push-reply", {
        packageName: config.packageName,
        serviceAccountJson: config.serviceAccountJson,
        reviewId: r.id,
        replyText: text,
      });
      if (!data.success)
        throw Error("Publication unconfirmed. Sync before retrying.");
      change(r.id, (old) => ({
        ...old,
        status: "REPLIED",
        draft: text,
        failure: undefined,
        pushedReply: { text, pushedAt: data.pushedAt, pushedBy: "Google Play" },
      }));
      showToast("Reply published");
    } catch (e) {
      change(r.id, (old) => ({ ...old, failure: String(e) }));
      showToast("Publication failed. Draft retained.");
    } finally {
      lock("");
    }
  }
  const batch = rows.filter(
    (item) =>
      selected.includes(item.id) && matches(item, "Unanswered") && !draft(item),
  );
  return (
    <div ref={root}>
      <div className="row views">
        {[
          "All",
          "Unanswered",
          "Critical",
          "Drafts",
          "Published",
          "Dismissed",
        ].map((v) => (
          <button
            key={v}
            aria-pressed={view === v}
            onClick={() => {
              setView(v);
              filter({});
            }}
          >
            {v}{" "}
            <small>{reviews.filter((item) => matches(item, v)).length}</small>
          </button>
        ))}
      </div>
      <div className="row filters">
        <label className="control">
          <Search />
          <input
            placeholder="Search reviews"
            value={f.search}
            onChange={(e) => filter({ search: e.target.value })}
          />
        </label>
        {options("rating", "Rating", ["5", "4", "3", "2", "1"])}
        {options(
          "version",
          "Version",
          reviews.map((r) => r.metadata.appVersionName),
        )}
        {options(
          "language",
          "Language",
          reviews.map((r) => r.metadata.deviceLanguage),
        )}
        {options("sort", "Sort", ["Newest", "Oldest", "Lowest", "Highest"])}
        {(["from", "to"] as const).map((k) => (
          <input
            key={k}
            type="date"
            aria-label={k}
            className="control"
            value={f[k]}
            onChange={(e) => filter({ [k]: e.target.value })}
          />
        ))}
        <button
          onClick={() => {
            filter(defaults);
            setView("All");
          }}
        >
          Reset
        </button>
      </div>
      {!r ? (
        <section className="panel">
          No matching reviews. Reset filters to see everything.
        </section>
      ) : (
        <div className={"split panel " + (id && id === r.id ? "reading" : "")}>
          <div className="queue">
            <div className="row strip">
              <label>
                <input
                  type="checkbox"
                  checked={visible.every((x) => selected.includes(x.id))}
                  onChange={(e) =>
                    select(
                      e.target.checked
                        ? Array.from(
                            new Set([...selected, ...visible.map((x) => x.id)]),
                          )
                        : selected.filter(
                            (key) => !visible.some((x) => x.id === key),
                          ),
                    )
                  }
                />{" "}
                {rows.length} reviews
              </label>
              <button
                className="control"
                disabled={!!busy || !batch.length}
                onClick={() => generate(batch)}
              >
                <Sparkles />
                {busy || "Draft selected (" + batch.length + ")"}
              </button>
            </div>
            <div className="scrollList" key={current}>
              {visible.map((item, i) => (
                <div key={item.id} className="entry" data-active={item === r}>
                  <input
                    aria-label={"Select " + item.authorName}
                    type="checkbox"
                    checked={selected.includes(item.id)}
                    onChange={(e) =>
                      select(
                        e.target.checked
                          ? [...selected, item.id]
                          : selected.filter((x) => x !== item.id),
                      )
                    }
                  />
                  <button onClick={() => move(current * 40 + i)}>
                    <b>{item.authorName}</b>
                    <small>{item.reviewDate.slice(0, 10)}</small>
                    <div>
                      <span className="stars">{"★".repeat(item.rating)}</span> ·{" "}
                      {item.failure
                        ? "Failed"
                        : matches(item, "Drafts")
                          ? "Draft"
                          : item.status.toLowerCase()}
                    </div>
                    <p>{item.reviewText || "Rating only"}</p>
                  </button>
                </div>
              ))}
            </div>
            <div className="row strip">
              <button
                aria-label="Previous page"
                disabled={!current}
                onClick={() => {
                  paginate(current - 1);
                  focus("");
                }}
              >
                <ChevronLeft />
              </button>
              Page {current + 1} of {Math.ceil(rows.length / 40)}
              <button
                aria-label="Next page"
                disabled={(current + 1) * 40 >= rows.length}
                onClick={() => {
                  paginate(current + 1);
                  focus("");
                }}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <article key={r.id}>
            <div className="row strip">
              <button className="back" onClick={() => focus("")}>
                <ArrowLeft /> Inbox
              </button>
              <small>
                {r.source || "Saved"} · {r.reviewDate.slice(0, 10)}
              </small>
              <div className="row">
                <button
                  aria-label="Previous review (K)"
                  disabled={!index}
                  onClick={() => move(index - 1)}
                >
                  <ChevronLeft />
                </button>
                {index + 1} / {rows.length}
                <button
                  aria-label="Next review (J)"
                  disabled={index === rows.length - 1}
                  onClick={() => move(index + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            <div className="row">
              <strong className="avatar">{r.authorName.charAt(0)}</strong>
              <div>
                <h2>{r.authorName}</h2>
                <span className="stars">
                  {"★".repeat(r.rating)}
                  {"☆".repeat(5 - r.rating)}
                </span>
              </div>
            </div>
            <p className="quote">{r.reviewText || "Rating only"}</p>
            {r.translatedText && r.translatedText !== r.reviewText && (
              <p>{r.translatedText}</p>
            )}
            <small>
              {[
                r.metadata.deviceName,
                r.metadata.androidVersion,
                r.metadata.deviceLanguage,
                r.metadata.appVersionName,
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
            {r.pushedReply && (
              <blockquote>Published · {r.pushedReply.text}</blockquote>
            )}
            <hr />
            <h2>Developer reply</h2>
            <textarea
              aria-label="Reply"
              disabled={!!busy}
              value={text}
              placeholder="Write your reply or generate a draft…"
              onChange={(e) => {
                const value = e.currentTarget.value;
                change(r.id, (old) => ({ ...old, draft: value }));
              }}
            />
            <div className="row strip">
              <small>
                {r.aiReply?.model} {r.aiReply?.fallbackReason}
              </small>
              <span className={text.length > 350 ? "text-destructive" : ""}>
                {text.length} / 350
              </span>
            </div>
            {text === r.aiReply?.text && <p>{r.aiReply.translatedText}</p>}
            {r.failure && <p role="alert">{r.failure}</p>}
            <input
              className="control w-full"
              placeholder="Instruct AI (optional)"
              value={instruction}
              onChange={(e) =>
                instruct({ ...directions, [r.id]: e.target.value })
              }
            />
            <div className="row edits">
              {text &&
                ["Shorter", "Friendlier", "Professional", "Empathetic"].map(
                  (t) => (
                    <button
                      className="control"
                      disabled={!!busy}
                      key={t}
                      onClick={() =>
                        generate(
                          [r],
                          instruction + " " + t + ", within 350 characters",
                        )
                      }
                    >
                      {t}
                    </button>
                  ),
                )}
              {r.previous !== undefined && (
                <button
                  disabled={!!busy}
                  onClick={() =>
                    change(r.id, (old) => ({
                      ...old,
                      draft: old.previous,
                      previous: text,
                    }))
                  }
                >
                  Undo rewrite
                </button>
              )}
            </div>
            <div className="row strip">
              <button
                className="control"
                disabled={!!busy}
                onClick={() => generate([r], instruction)}
              >
                <Sparkles />
                {busy || (text ? "Regenerate" : "Generate draft")}
              </button>
              {r.status !== "REPLIED" && (
                <button
                  disabled={!!busy}
                  onClick={() =>
                    change(r.id, (old) => ({
                      ...old,
                      status:
                        old.status === "DISMISSED" ? "PENDING" : "DISMISSED",
                    }))
                  }
                >
                  {r.status === "DISMISSED" ? "Restore" : "Dismiss"}
                </button>
              )}
              <button
                className="control primaryAction"
                disabled={
                  !!busy ||
                  !text.trim() ||
                  text.length > 350 ||
                  text === r.pushedReply?.text ||
                  !config.packageName ||
                  r.status === "DISMISSED"
                }
                onClick={publish}
              >
                <Send />
                Publish reply
              </button>
            </div>
            {!config.packageName && (
              <p>Save a package in Settings to publish.</p>
            )}
          </article>
        </div>
      )}
    </div>
  );
}
