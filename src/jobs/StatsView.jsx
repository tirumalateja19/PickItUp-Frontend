import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Loader2 } from "lucide-react";
import api from "../api/axios";

const PRESETS = [
  { value: "today", label: "Today" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom" },
];

const SEGMENTS = [
  { key: "open", label: "Open", color: "#2563EB" },
  { key: "completed", label: "Completed", color: "#16A34A" },
  { key: "cancelled", label: "Cancelled", color: "#DC2626" },
];

// local date (not UTC) as YYYY-MM-DD, so "today" is the person's today
const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

const presetRange = (preset) => {
  const now = new Date();
  if (preset === "today") return { from: ymd(now), to: ymd(now) };
  if (preset === "week") {
    const from = new Date(now);
    from.setDate(from.getDate() - 6);
    return { from: ymd(from), to: ymd(now) };
  }
  if (preset === "month") {
    return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: ymd(now) };
  }
  return { from: "", to: "" };
};

const formatDay = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const pctOf = (value, total) => (total ? Math.round((value / total) * 100) : 0);

const StatsView = ({ endpoint, allowAll = true }) => {
  const presets = allowAll ? PRESETS : PRESETS.filter((p) => p.value !== "all");

  const [preset, setPreset] = useState("week");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { from, to } =
    preset === "custom" ? { from: fromDate, to: toDate } : presetRange(preset);
  const ready = preset === "all" || Boolean(from && to);

  useEffect(() => {
    if (!ready) return undefined;

    let ignore = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get(endpoint, {
          params: { fromDate: from, toDate: to },
        });
        if (!ignore) setStats(data);
      } catch (err) {
        if (!ignore) {
          setError(err?.response?.data?.message || "Failed to load stats");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [endpoint, ready, from, to]);

  const total = stats?.totalJobs ?? 0;
  const chartData = SEGMENTS.map((s) => ({
    ...s,
    value: stats?.[s.key] ?? 0,
  })).filter((s) => s.value > 0);

  const rangeText =
    preset === "all"
      ? "Every job so far"
      : from && to
        ? from === to
          ? formatDay(from)
          : `${formatDay(from)} to ${formatDay(to)}`
        : "";

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      {/* Range: scrolls sideways on a narrow phone instead of wrapping */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {presets.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setPreset(opt.value)}
            className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition ${
              preset === opt.value
                ? "border-black bg-black text-white"
                : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {preset === "custom" && (
        <div className="grid grid-cols-2 gap-3">
          {[
            ["From", fromDate, setFromDate],
            ["To", toDate, setToDate],
          ].map(([label, value, setValue]) => (
            <label key={label} className="block text-sm text-gray-600">
              {label}
              <input
                type="date"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none focus:border-black"
              />
            </label>
          ))}
        </div>
      )}

      {rangeText && <p className="text-sm text-gray-500">{rangeText}</p>}

      {!ready && (
        <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500">
          Pick both dates to see the numbers.
        </p>
      )}

      {ready && loading && (
        <div className="flex justify-center py-16">
          <Loader2 size={28} className="animate-spin text-black" />
        </div>
      )}

      {ready && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {ready && !loading && !error && stats && (
        <>
          <div className="rounded-2xl bg-black p-5 text-white">
            <p className="text-sm text-gray-300">Total jobs</p>
            <p className="mt-1 text-5xl font-bold tabular-nums">{total}</p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {SEGMENTS.map((s) => {
              const value = stats[s.key] ?? 0;
              const pct = pctOf(value, total);
              return (
                <div
                  key={s.key}
                  className="rounded-xl border border-gray-200 bg-white p-3 sm:p-4"
                >
                  <p className="text-xs font-medium text-gray-500">{s.label}</p>
                  <p
                    className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl"
                    style={{ color: s.color }}
                  >
                    {value}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: s.color }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-400">{pct}%</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            {chartData.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                No jobs found in this date range.
              </p>
            ) : (
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-around">
                <div className="relative h-48 w-48 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="label"
                        innerRadius={58}
                        outerRadius={86}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {chartData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-black">{total}</span>
                    <span className="text-[10px] uppercase tracking-widest text-gray-400">
                      jobs
                    </span>
                  </div>
                </div>

                <ul className="w-full max-w-xs space-y-2">
                  {chartData.map((s) => (
                    <li
                      key={s.key}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="flex items-center gap-2 text-gray-700">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                        {s.label}
                      </span>
                      <span className="font-semibold tabular-nums text-black">
                        {s.value}
                        <span className="ml-1 font-normal text-gray-400">
                          ({pctOf(s.value, total)}%)
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default StatsView;
