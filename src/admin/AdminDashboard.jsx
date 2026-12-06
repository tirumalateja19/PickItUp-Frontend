import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  ChevronDown,
  Calendar,
  Lock,
  Search,
  Loader2,
  Archive,
  Pencil,
  Download,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "Open", label: "Open" },
  { value: "Completed", label: "Closed" },
  { value: "Cancelled", label: "Cancelled" },
  { value: "Assigned", label: "Assigned" },
  { value: "PickedUp", label: "Picked Up" },
  { value: "AtOffice", label: "At Office" },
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
  Created: "bg-gray-400",
  Assigned: "bg-blue-500",
  PickedUp: "bg-purple-500",
  AtOffice: "bg-indigo-500",
  Dispatched: "bg-green-500",
  Cancelled: "bg-red-500",
};

const ARCHIVABLE_STATUSES = ["Dispatched", "Cancelled"];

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

const AdminDashboard = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // the dashboard tiles open this list with ?status= and ?payment=pending
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") || "";
  const [statusFilter, setStatusFilter] = useState(
    STATUS_OPTIONS.some((o) => o.value === initialStatus) ? initialStatus : "",
  );
  const [paymentFilter, setPaymentFilter] = useState(
    searchParams.get("payment") === "pending" ? "pending" : "",
  );
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [clientNameFilter, setClientNameFilter] = useState("");
  const [assignedToFilter, setAssignedToFilter] = useState(
    searchParams.get("assignedToId") || "",
  );

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [confirmArchiveId, setConfirmArchiveId] = useState(null);
  const [archivingId, setArchivingId] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Wait 400ms after typing stops before updating the debounced value.
  useEffect(() => {
    const timer = setTimeout(() => {
      setClientNameFilter(searchInput);
      setCurrentPage(1); // reset page once the debounced search actually fires
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const [partners, setPartners] = useState([]);
  const [partnersLoading, setPartnersLoading] = useState(true);

  useEffect(() => {
    const fetchPartners = async () => {
      setPartnersLoading(true);
      try {
        const response = await api.get("/api/admin/partners");
        setPartners(response.data.partners);
      } catch (err) {
        console.error("Failed to load partners", err);
      } finally {
        setPartnersLoading(false);
      }
    };
    fetchPartners();
  }, []);

  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = { page: currentPage, limit: 10 };
        if (statusFilter) params.status = statusFilter;
        if (assignedToFilter) params.assignedToId = assignedToFilter;
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
        if (clientNameFilter) params.clientName = clientNameFilter;
        if (paymentFilter) params.payment = paymentFilter;

        const response = await api.get("/api/jobs", { params });
        setJobs(response.data.totalJobs);
        setTotalPages(response.data.totalPages);
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to load jobs");
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, [
    statusFilter,
    assignedToFilter,
    fromDate,
    toDate,
    clientNameFilter,
    paymentFilter,
    currentPage,
  ]);

  const handleArchive = async (jobId) => {
    setArchivingId(jobId);
    try {
      const response = await api.patch(`/api/jobs/${jobId}/archive`);
      toast.success(response.data.message || "Job archived");
      setJobs((prev) => prev.filter((job) => job._id !== jobId));
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to archive job");
    } finally {
      setArchivingId(null);
      setConfirmArchiveId(null);
    }
  };

  // Exports every job matching the current filters (not just this page)
  const handleExport = async () => {
    setExporting(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (assignedToFilter) params.assignedToId = assignedToFilter;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      if (clientNameFilter) params.clientName = clientNameFilter;
      if (paymentFilter) params.payment = paymentFilter;

      const response = await api.get("/api/jobs/export/csv", {
        params,
        responseType: "blob",
      });
      const blobUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `jobs-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      toast.success("Export ready");
    } catch {
      toast.error("Failed to export jobs");
    } finally {
      setExporting(false);
    }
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

        <PillSelect
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="min-w-0 sm:w-auto"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.value === "" ? "Status" : opt.label}
            </option>
          ))}
        </PillSelect>

        <PillSelect
          value={assignedToFilter}
          onChange={(e) => {
            setAssignedToFilter(e.target.value);
            setCurrentPage(1);
          }}
          disabled={partnersLoading}
          className="min-w-0 sm:w-auto"
        >
          <option value="">Assigned to</option>
          {partners.map((partner) => (
            <option key={partner._id} value={partner._id}>
              {partner.userName}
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
              setCurrentPage(1);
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
              setCurrentPage(1);
            }}
            className="bg-transparent focus:outline-none text-sm min-w-0 flex-1"
          />
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          title="Download the jobs matching the current filters as a CSV file (archived jobs included)"
          className="col-span-2 flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-gray-300 bg-white text-sm text-gray-700 hover:bg-gray-50 transition disabled:opacity-50 sm:col-span-1 sm:ml-auto"
        >
          {exporting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Download className="size-4" />
          )}
          Export CSV
        </button>
      </div>

      {paymentFilter === "pending" && (
        <div className="mb-4 flex items-center gap-2">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">
            Payment pending
          </span>
          <button
            type="button"
            onClick={() => {
              setPaymentFilter("");
              setCurrentPage(1);
            }}
            className="text-sm text-gray-600 underline hover:text-black"
          >
            Clear
          </button>
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-10">
          <Loader2 size={32} className="animate-spin text-black" />
        </div>
      )}

      {!loading && !error && jobs.length === 0 && (
        <p className="text-gray-500">No jobs found.</p>
      )}

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg py-2 px-3 mb-4">
          {error}
        </div>
      )}

      {!loading && !error && jobs.length > 0 && (
        <div className="flex flex-col gap-3">
          {jobs.map((job) => {
            const { day, month } = formatDateBadge(job.scheduledTime);
            const dotColor = STATUS_DOT_COLOR[job.status] || "bg-gray-400";
            const canArchive =
              ARCHIVABLE_STATUSES.includes(job.status) && !job.isArchived;
            // mirrors the backend rule on PATCH /api/jobs/:id
            const canEdit = !job.locked && !job.cancelled && !job.isArchived;
            const editBlockedReason = job.locked
              ? "Job is locked. Unlock it to edit"
              : "Cancelled jobs can't be edited";

            return (
              // Mobile: two stacked rows (info, then actions). md+: one row.
              <div
                key={job._id}
                className="flex flex-col gap-3 bg-white rounded-2xl border border-gray-200 p-3 sm:p-4 md:flex-row md:items-center md:gap-4"
              >
                {/* Row 1 on mobile: date badge + name + quick info */}
                <div className="flex min-w-0 items-center gap-3 md:contents">
                  <div className="flex flex-col items-center justify-center w-14 h-14 rounded-xl border border-gray-200 shrink-0">
                    <span className="text-lg font-semibold text-black leading-none">
                      {day}
                    </span>
                    <span className="text-xs text-gray-500">{month}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg md:text-xl text-black capitalize truncate">
                      {job.clientName}
                    </p>

                    {/* Mobile-only summary (these columns are hidden below md) */}
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500 md:hidden">
                      <span className="flex items-center gap-1.5 capitalize">
                        <span className={`size-2 rounded-full ${dotColor}`} />
                        {job.status}
                        {job.locked && (
                          <Lock className="size-3 text-red-600" />
                        )}
                      </span>
                      {job.clientCity && (
                        <span className="truncate max-w-[9rem]">
                          {job.clientCity}
                        </span>
                      )}
                      <span className="truncate max-w-[9rem]">
                        {job.assignedTo || "Unassigned"}
                      </span>
                    </div>
                  </div>
                </div>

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
                  <span className="text-gray-400 text-xs">Assigned to</span>
                  <span className="text-black truncate">
                    {job.assignedTo || "Unassigned"}
                  </span>
                </div>

                {/* Row 2 on mobile: actions. md:contents keeps the original
                    single-row layout on larger screens. */}
                <div className="flex items-center gap-2 md:contents">
                  {canEdit ? (
                    <Link
                      to={`/admin/jobs/${job._id}/edit`}
                      title="Edit job"
                      className="flex items-center justify-center size-9 rounded-full border border-gray-300 text-gray-500 hover:bg-gray-50 hover:text-black transition shrink-0"
                    >
                      <Pencil className="size-4" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title={editBlockedReason}
                      className="flex items-center justify-center size-9 rounded-full border border-gray-300 text-gray-500 opacity-30 cursor-not-allowed shrink-0"
                    >
                      <Pencil className="size-4" />
                    </button>
                  )}

                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmArchiveId(
                          confirmArchiveId === job._id ? null : job._id,
                        )
                      }
                      disabled={!canArchive || archivingId === job._id}
                      title={
                        job.isArchived
                          ? "Already archived"
                          : canArchive
                            ? "Archive job"
                            : "Only dispatched or cancelled jobs can be archived"
                      }
                      className="flex items-center justify-center size-9 rounded-full border border-gray-300 text-gray-500 hover:bg-gray-50 hover:text-black transition disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                    >
                      {archivingId === job._id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Archive className="size-4" />
                      )}
                    </button>

                    {confirmArchiveId === job._id && canArchive && (
                      <div className="absolute left-0 md:left-auto md:right-0 top-11 z-10 w-56 bg-white border border-gray-200 rounded-xl shadow-lg p-3">
                        <p className="text-sm text-black mb-3">
                          Archive this job?
                        </p>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmArchiveId(null)}
                            className="text-xs px-3 py-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchive(job._id)}
                            className="text-xs px-3 py-1.5 rounded-lg bg-black text-white hover:bg-gray-800 transition"
                          >
                            Yes, archive
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Fills the rest of the row on mobile */}
                  <Link
                    to={`/admin/jobs/${job._id}`}
                    className={`flex-1 text-center text-sm font-medium px-4 py-2 rounded-full border transition md:flex-none md:shrink-0 ${
                      job.locked
                        ? "border-red-300 text-red-600 hover:bg-red-50"
                        : "border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    View details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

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

export default AdminDashboard;
