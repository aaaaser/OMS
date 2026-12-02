import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { EventTable } from "../components/events/EventTable";
import { useStreamWorkspace } from "../context/StreamWorkspaceContext";
import { OverlayType } from "../types/stream";

type EventFilter = "all" | "follow" | "comment" | "gift" | "like" | "share";

const FILTER_OPTIONS: { value: EventFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "follow", label: "Follow" },
  { value: "comment", label: "Comment" },
  { value: "gift", label: "Gift" },
  { value: "like", label: "Like" },
  { value: "share", label: "Share" },
];

export function EventsPage() {
  const { events } = useStreamWorkspace();
  const [filter, setFilter] = useState<EventFilter>("all");
  const [query, setQuery] = useState("");

  const filteredEvents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return events.filter((event) => {
      const matchesType =
        filter === "all" || (event.type as OverlayType) === filter;
      const matchesQuery =
        !normalizedQuery ||
        event.username.toLowerCase().includes(normalizedQuery) ||
        (event.message ?? "").toLowerCase().includes(normalizedQuery);
      return matchesType && matchesQuery;
    });
  }, [events, filter, query]);

  const handleReset = () => {
    setFilter("all");
    setQuery("");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        {/* Segmented Filter Controls */}
        <div
          role="tablist"
          aria-label="Filter events by type"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#11131B] p-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(option.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? "bg-[#7C5CFF] text-white shadow-sm"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search username or message..."
            aria-label="Search events"
            className="w-full rounded-lg border border-white/[0.08] bg-[#11131B] py-2 pr-3 pl-9 text-xs text-white placeholder-zinc-500 transition-colors focus:border-[#7C5CFF] focus:outline-none"
          />
        </div>
      </div>

      <EventTable events={filteredEvents} onResetFilters={handleReset} />
    </div>
  );
}
