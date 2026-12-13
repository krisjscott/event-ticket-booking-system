import { EventSearchQuery } from "../types";
import { EVENT_CATEGORIES } from "../utils/formatters";

interface SearchFiltersProps {
  filters: EventSearchQuery;
  onChange: (nextFilters: EventSearchQuery) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export function SearchFilters({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
}: SearchFiltersProps) {
  function updateField(field: keyof EventSearchQuery, value: string) {
    onChange({
      ...filters,
      [field]: value,
    });
  }

  const activeCategory = filters.category ?? "";

  return (
    <section
      aria-label="Search and filter events"
      className="rounded-xl border border-paper-border bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-2 pb-4">
        <button
          type="button"
          onClick={() => updateField("category", "")}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            activeCategory === ""
              ? "border-ink bg-ink text-paper"
              : "border-paper-border bg-paper text-ink-muted hover:text-ink"
          }`}
        >
          All Categories
        </button>
        {EVENT_CATEGORIES.map((categoryItem) => {
          const isSelected = activeCategory === categoryItem.value;
          return (
            <button
              key={categoryItem.value}
              type="button"
              onClick={() =>
                updateField("category", isSelected ? "" : categoryItem.value)
              }
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isSelected
                  ? "border-ink bg-ink text-paper"
                  : "border-paper-border bg-paper text-ink-muted hover:text-ink"
              }`}
            >
              {categoryItem.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 border-t border-paper-border pt-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="filter-name" className="block text-xs font-semibold text-ink-muted">
            Event name
          </label>
          <input
            id="filter-name"
            type="text"
            value={filters.name ?? ""}
            onChange={(event) => updateField("name", event.target.value)}
            placeholder="Search concerts, summits, matches..."
            className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:bg-white"
          />
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-xs font-semibold text-ink-muted">
            Venue or city
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue ?? ""}
            onChange={(event) => updateField("venue", event.target.value)}
            placeholder="Mumbai, Bengaluru..."
            className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:bg-white"
          />
        </div>

        <div>
          <label htmlFor="filter-from" className="block text-xs font-semibold text-ink-muted">
            From date
          </label>
          <input
            id="filter-from"
            type="date"
            value={filters.from ?? ""}
            onChange={(event) => updateField("from", event.target.value)}
            className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:bg-white"
          />
        </div>

        <div>
          <label htmlFor="filter-to" className="block text-xs font-semibold text-ink-muted">
            To date
          </label>
          <input
            id="filter-to"
            type="date"
            value={filters.to ?? ""}
            onChange={(event) => updateField("to", event.target.value)}
            className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="block text-xs font-semibold text-ink-muted">
              Min ₹
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="1"
              value={filters.minPrice ?? ""}
              onChange={(event) => updateField("minPrice", event.target.value)}
              placeholder="0"
              className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-2.5 py-2 text-sm tabular-nums text-ink placeholder:text-ink-faint focus:border-accent focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-semibold text-ink-muted">
              Max ₹
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="1"
              value={filters.maxPrice ?? ""}
              onChange={(event) => updateField("maxPrice", event.target.value)}
              placeholder="5000"
              className="mt-1 w-full rounded-lg border border-paper-border bg-paper px-2.5 py-2 text-sm tabular-nums text-ink placeholder:text-ink-faint focus:border-accent focus:bg-white"
            />
          </div>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
          >
            Clear all filters
          </button>
        </div>
      )}
    </section>
  );
}
