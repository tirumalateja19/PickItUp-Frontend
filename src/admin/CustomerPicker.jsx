import { useEffect, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import api from "../api/axios";

// Search saved (repeat) customers by name or number and pick one, so the form
// does not have to be typed again. The parent decides what to fill in.
const CustomerPicker = ({ onSelect }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return undefined;

    let ignore = false;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/api/customers", {
          params: { search: term, limit: 5 },
        });
        if (!ignore) setResults(data.customers);
      } catch {
        if (!ignore) setResults([]);
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 300);

    return () => {
      ignore = true;
      clearTimeout(t);
    };
  }, [term]);

  const pick = (customer) => {
    onSelect(customer);
    setQuery("");
    setResults([]);
  };

  const showList = term.length >= 2;

  return (
    <div>
      <label
        htmlFor="customerSearch"
        className="mb-2 block text-sm font-medium text-gray-700"
      >
        Repeat customer? Search to fill the details
      </label>
      <div className="relative">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
        />
        <input
          id="customerSearch"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
          placeholder="Name or number"
          className="w-full rounded-lg border border-gray-300 py-3 pl-11 pr-11 text-base outline-none transition focus:border-black"
        />
        {loading ? (
          <Loader2
            size={18}
            className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-gray-500"
          />
        ) : (
          query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-500 hover:text-black"
            >
              <X size={18} />
            </button>
          )
        )}
      </div>

      {showList && !loading && (
        <div className="mt-2 overflow-hidden rounded-lg border border-gray-200 bg-white">
          {results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-gray-500">
              No saved customer found. Fill the form below.
            </p>
          ) : (
            results.map((c) => (
              <button
                key={c.phone}
                type="button"
                onClick={() => pick(c)}
                className="flex min-h-12 w-full items-center justify-between gap-3 border-b border-gray-100 px-4 py-2 text-left last:border-b-0 hover:bg-gray-50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold capitalize text-black">
                    {c.name}
                  </span>
                  <span className="block truncate text-xs text-gray-500">
                    {c.phone}
                    {c.city ? ` · ${c.city}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-gray-500">
                  {c.jobCount} {c.jobCount === 1 ? "parcel" : "parcels"}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default CustomerPicker;
