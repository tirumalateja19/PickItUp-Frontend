import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  ChevronDown,
  Calendar,
  Lock,
  Loader2,
  Search,
  MapPin,
} from "lucide-react";
import api from "../api/axios";
import toast from "react-hot-toast";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "Open", label: "Open" },
  { value: "Completed", label: "Closed" },
  { value: "Assigned", label: "Assigned" },
  { value: "PickedUp", label: "Picked Up" },
  { value: "AtOffice", label: "At Office" },
  { value: "Cancelled", label: "Cancelled" },
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const formatDateBadge = (isoString) => {
  if (!isoString) return { day: "--", month: "" };
  const d = new Date(isoString);
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: MONTHS[d.getMonth()],
  };
};

const STATUS_DOT_COLOR = {
  Assigned: "bg-blue-500",
  PickedUp: "bg-purple-500",
  AtOffice: "bg-indigo-500",
  Dispatched: "bg-green-500",
};

// `className` styles the wrapper so callers can control width/grid placement.
const PillSelect = ({ children, className = "", ...props }) => (
  <div className={`relative ${className}`}>
    <select
      {...props}
      className="w-full appearance-none pl-4 pr-8 py-2 rounded-full border border-gray-200 bg-white text-sm text-gray-700 focus:outline-none"
    >
      {children}
    </select>
    <ChevronDown className="size-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
  </div>
);

const PartnerDashboard = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filter state
  // the dashboard tiles open this list with ?status=
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") || "";
  const [statusFilter, setStatusFilter] = useState(
    STATUS_OPTIONS.some((o) => o.value === initialStatus) ? initialStatus : "",
  );
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [clientNameFilter, setClientNameFilter] = useState("");

  const navigate = useNavigate();

  // Wait 400ms after typing stops before updating the debounced value.
  useEffect(() => {
    const timer = setTimeout(() => {
      setClientNameFilter(searchInput);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch Jobs with standard pagination
  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = { page: currentPage, limit: 10 };
        if (statusFilter) params.status = statusFilter;
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
        if (clientNameFilter) params.clientName = clientNameFilter;

        const response = await api.get("/api/partner/jobs", { params });
        setJobs(response.data.jobs);
        setTotalPages(response.data.totalPages || 1);
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to load jobs");
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, [statusFilter, fromDate, toDate, clientNameFilter, currentPage]);

  const handleJobClick = (job) => {
    if (job.locked) {
      toast.error("Cannot access — this job is locked");
      return;
    }
    navigate(`/partner/jobs/${job._id}`);
  };

  return (
    <div className="p-2">
      {/* Pill filter bar: 2-column grid on mobile, wrapping flex row from sm up */}
      <div className="grid grid-cols-2 gap-2 mb-6 sm:flex sm:flex-wrap">
        {/* Search: full width on mobile */}
        <div className="col-span-2 flex items-center gap-2 pl-4 pr-3 py-2 rounded-full border border-gray-400 bg-white text-sm text-gray-700 sm:col-span-1">
          <Search className="size-4 shrink-0 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search client name"
            className="bg-transparent focus:outline-none text-sm w-full min-w-0 sm:w-40"
          />
        </div>

        {/* Status: full width on mobile */}
        <PillSelect
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1); // Reset page on filter change
          }}
          className="col-span-2 sm:col-span-1 sm:w-auto"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </PillSelect>

        {/* From / To sit side by side on mobile. The calendar icon is hidden
            there because the native date input already shows one. */}
        <div className="flex min-w-0 items-center gap-2 pl-3 pr-2 py-2 rounded-full border border-gray-200 bg-white text-sm text-gray-700 sm:pl-4 sm:pr-3">
          <Calendar className="hidden size-4 shrink-0 text-gray-400 sm:block" />
          <span className="text-gray-400">From</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setCurrentPage(1); // Reset page on filter change
            }}
            className="bg-transparent focus:outline-none text-sm min-w-0 flex-1"
          />
        </div>

        <div className="flex min-w-0 items-center gap-2 pl-3 pr-2 py-2 rounded-full border border-gray-200 bg-white text-sm text-gray-700 sm:pl-4 sm:pr-3">
          <Calendar className="hidden size-4 shrink-0 text-gray-400 sm:block" />
          <span className="text-gray-400">To</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setCurrentPage(1); // Reset page on filter change
            }}
            className="bg-transparent focus:outline-none text-sm min-w-0 flex-1"
          />
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-10">
          <Loader2 size={32} className="animate-spin text-black" />
        </div>
      )}

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg py-2 px-3 mb-4">
          {error}
        </div>
      )}

      {!loading && !error && jobs.length === 0 && (
        <p className="text-gray-500">No jobs found.</p>
      )}

      {!loading && !error && jobs.length > 0 && (
        <div className="flex flex-col gap-3">
          {jobs.map((job) => {
            const { day, month } = formatDateBadge(job.scheduledTime);
            const dotColor = STATUS_DOT_COLOR[job.status] || "bg-gray-400";

            return (
              // Mobile: two stacked rows (info, then actions). md+: one row.
              <div
                key={job._id}
                className="flex flex-col gap-3 bg-white rounded-2xl border border-gray-200 p-3 sm:p-4 md:flex-row md:items-center md:gap-4"
              >
                {/* Row 1 on mobile: date badge + title/address + quick info */}
                <div className="flex min-w-0 items-center gap-3 md:contents">
                  {/* Date badge */}
                  <div className="flex flex-col items-center justify-center w-14 h-14 rounded-xl border border-gray-200 shrink-0">
                    <span className="text-lg font-semibold text-black leading-none">
                      {day}
                    </span>
                    <span className="text-xs text-gray-500">{month}</span>
                  </div>

                  {/* Title + address */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-black capitalize truncate">
                      {job.clientName}
                    </p>
                    <p className="text-sm text-gray-500 truncate">
                      {job.clientAddress}, {job.clientCity}
                    </p>

                    {/* Mobile-only summary (these columns are hidden below md) */}
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500 md:hidden">
                      <span className="flex items-center gap-1.5 capitalize">
                        <span className={`size-2 rounded-full ${dotColor}`} />
                        {job.status}
                        {job.locked && <Lock className="size-3 text-red-600" />}
                      </span>
                      {job.networkName && (
                        <span className="truncate max-w-[10rem]">
                          {job.networkName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Location / Status / Network (desktop) */}
                <div className="hidden md:flex flex-col text-sm w-32 shrink-0">
                  <span className="text-gray-400 text-xs">Location</span>
                  <span className="text-black truncate">{job.clientCity}</span>
                </div>

                <div className="hidden md:flex flex-col text-sm w-32 shrink-0">
                  <span className="text-gray-400 text-xs">Status</span>
                  <span className="flex items-center gap-1.5 text-black capitalize">
                    <span className={`size-2 rounded-full ${dotColor}`} />
                    {job.status}
                    {job.locked && <Lock className="size-3.5 text-red-600" />}
                  </span>
                </div>

                <div className="hidden md:flex flex-col text-sm w-32 shrink-0">
                  <span className="text-gray-400 text-xs">Network</span>
                  <span className="text-black truncate">
                    {job.networkName || "—"}
                  </span>
                </div>

                {/* Row 2 on mobile: actions. md:contents keeps the original
                    single-row layout on larger screens. */}
                <div className="flex items-center gap-2 md:contents">
                  {job.mapLink && (
                    <a
                      href={job.mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open map"
                      className="flex items-center justify-center size-9 rounded-full border border-gray-300 text-gray-500 hover:bg-gray-50 hover:text-black transition shrink-0"
                    >
                      <MapPin className="size-4" />
                    </a>
                  )}

                  {/* Fills the rest of the row on mobile */}
                  <button
                    onClick={() => handleJobClick(job)}
                    className={`flex-1 text-center text-sm font-medium px-4 py-2 rounded-full border transition md:flex-none md:shrink-0 ${
                      job.locked
                        ? "border-red-300 text-red-600 hover:bg-red-50"
                        : "border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    View details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Standard Numbered Pagination */}
      {!loading && !error && totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-6">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-1.5 rounded-full border border-gray-300 text-sm text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Prev
          </button>
          <span className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="px-4 py-1.5 rounded-full border border-gray-300 text-sm text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default PartnerDashboard;
