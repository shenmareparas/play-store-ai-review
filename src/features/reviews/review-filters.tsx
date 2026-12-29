import { Search } from "lucide-react";
import type { Review } from "@/types/play-store";
import {
  matchesReviewView,
  REVIEW_VIEWS,
  DEFAULT_FILTERS,
  type ReviewView,
} from "./review-queries";
type ReviewFiltersProps = {
  reviews: Review[];
  view: ReviewView;
  setView: (view: ReviewView) => void;
  filterValues: typeof DEFAULT_FILTERS;
  filter: (values: Partial<typeof DEFAULT_FILTERS>) => void;
};
export function ReviewFilters({
  reviews,
  view,
  setView,
  filterValues,
  filter,
}: ReviewFiltersProps) {
  function options(
    name: keyof typeof filterValues,
    label: string,
    values: string[],
  ) {
    return (
      <select
        className="control"
        aria-label={label}
        value={filterValues[name]}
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
  return (
    <>
      <div className="row views">
        {REVIEW_VIEWS.map((v) => (
          <button
            key={v}
            aria-pressed={view === v}
            onClick={() => {
              setView(v);
              filter({});
            }}
          >
            {v}{" "}
            <small>
              {reviews.filter((item) => matchesReviewView(item, v)).length}
            </small>
          </button>
        ))}
      </div>
      <div className="row filters">
        <label className="control">
          <Search />
          <input
            aria-label="Search reviews"
            placeholder="Search reviews"
            value={filterValues.search}
            onChange={(e) => filter({ search: e.target.value })}
          />
        </label>
        {options("rating", "Rating", ["5", "4", "3", "2", "1"])}
        {options(
          "version",
          "Version",
          reviews.map((review) => review.metadata.appVersionName),
        )}
        {options(
          "language",
          "Language",
          reviews.map((review) => review.metadata.deviceLanguage),
        )}
        {options("sort", "Sort", ["Newest", "Oldest", "Lowest", "Highest"])}
        {(["from", "to"] as const).map((k) => (
          <input
            key={k}
            type="date"
            aria-label={k}
            className="control"
            value={filterValues[k]}
            onChange={(e) => filter({ [k]: e.target.value })}
          />
        ))}
        <button
          onClick={() => {
            filter(DEFAULT_FILTERS);
            setView("All");
          }}
        >
          Reset
        </button>
      </div>
    </>
  );
}
