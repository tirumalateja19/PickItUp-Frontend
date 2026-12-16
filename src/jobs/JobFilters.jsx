import { Search, SlidersHorizontal, X } from "lucide-react";

// Search always on top; everything else sits behind the Filters button so the list
// starts right under it. Active filters show as chips that can be tapped away.
const JobFilters = ({
  search,
  onSearch,
  chips = [],
  open,
  onToggle,
  children,
  footer,
}) => (
  <div className="mb-4 flex flex-col gap-3">
    <div className="flex gap-2">
      <div className="relative min-w-0 flex-1">
        <Search
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search client name"
          className="min-h-12 w-full rounded-xl border border-gray-300 bg-white pl-11 pr-4 text-base outline-none transition focus:border-black focus:ring-2 focus:ring-black/10"
        />
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-12 shrink-0 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 transition hover:bg-gray-50"
      >
        <SlidersHorizontal size={18} />
        Filters
        {chips.length > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-black text-[11px] text-white">
            {chips.length}
          </span>
        )}
      </button>
    </div>

    {chips.length > 0 && (
      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.onClear}
            aria-label={`Remove filter: ${chip.label}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-gray-100 px-3 text-sm text-gray-800 transition hover:bg-gray-200"
          >
            {chip.label}
            <X size={14} />
          </button>
        ))}
      </div>
    )}

    {open && (
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">{children}</div>
        {footer && (
          <div className="mt-4 flex flex-col gap-2 border-t border-gray-200 pt-4 sm:flex-row">
            {footer}
          </div>
        )}
      </div>
    )}
  </div>
);

export default JobFilters;
