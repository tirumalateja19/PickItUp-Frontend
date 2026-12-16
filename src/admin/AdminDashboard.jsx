import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Archive, Download, Loader2, Pencil } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import JobCard from "../jobs/JobCard";
import JobFilters from "../jobs/JobFilters";
import { Button, SelectField, TextField } from "../components/form";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "Open", label: "Open" },
  { value: "Completed", label: "Closed" },
  { value: "Cancelled", label: "Cancelled" },
  { value: "Assigned", label: "Assigned" },
  { value: "PickedUp", label: "Picked Up" },
  { value: "AtOffice", label: "At Office" },
];

const ARCHIVABLE_STATUSES = ["Dispatched", "Cancelled"];

const AdminDashboard = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  const chips = [];
  if (statusFilter) {
    chips.push({
      key: "status",
      label: `Status: ${STATUS_OPTIONS.find((o) => o.value === statusFilter)?.label}`,
      onClear: () => {
        setStatusFilter("");
        setCurrentPage(1);
      },
    });
  }
  if (paymentFilter) {
    chips.push({
      key: "payment",
      label: "Payment pending",
      onClear: () => {
        setPaymentFilter("");
        setCurrentPage(1);
      },
    });
  }
  if (assignedToFilter) {
    chips.push({
      key: "partner",
      label: `Partner: ${partners.find((p) => p._id === assignedToFilter)?.userName || "selected"}`,
      onClear: () => {
        setAssignedToFilter("");
        setCurrentPage(1);
      },
    });
  }
  if (fromDate) {
    chips.push({
      key: "from",
      label: `From ${fromDate}`,
      onClear: () => {
        setFromDate("");
        setCurrentPage(1);
      },
    });
  }
  if (toDate) {
    chips.push({
      key: "to",
      label: `To ${toDate}`,
      onClear: () => {
        setToDate("");
        setCurrentPage(1);
      },
    });
  }

  const clearAllFilters = () => {
    setStatusFilter("");
    setPaymentFilter("");
    setAssignedToFilter("");
    setFromDate("");
    setToDate("");
    setCurrentPage(1);
  };

  const iconButton =
    "flex size-11 shrink-0 items-center justify-center rounded-xl border border-gray-300 text-gray-600 transition hover:bg-gray-50 hover:text-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="mx-auto w-full max-w-3xl">
      <JobFilters
        search={searchInput}
        onSearch={setSearchInput}
        chips={chips}
        open={filtersOpen}
        onToggle={() => setFiltersOpen((o) => !o)}
        footer={
          <>
            <Button
              type="button"
              tone="secondary"
              onClick={handleExport}
              loading={exporting}
              loadingText="Exporting..."
              title="Download the jobs matching the current filters as a CSV file (archived jobs included)"
            >
              <Download size={18} />
              Export CSV
            </Button>
            {chips.length > 0 && (
              <Button type="button" tone="secondary" onClick={clearAllFilters}>
                Clear filters
              </Button>
            )}
          </>
        }
      >
        <SelectField
          label="Status"
          name="statusFilter"
          className="col-span-2 sm:col-span-1"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.value === "" ? "All" : opt.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Assigned to"
          name="assignedToFilter"
          className="col-span-2 sm:col-span-1"
          value={assignedToFilter}
          disabled={partnersLoading}
          onChange={(e) => {
            setAssignedToFilter(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="">All partners</option>
          {partners.map((partner) => (
            <option key={partner._id} value={partner._id}>
              {partner.userName}
            </option>
          ))}
        </SelectField>
        <TextField
          label="From"
          name="fromDate"
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setCurrentPage(1);
          }}
        />
        <TextField
          label="To"
          name="toDate"
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setCurrentPage(1);
          }}
        />
      </JobFilters>

      {loading && (
        <div className="flex justify-center py-10">
          <Loader2 size={32} className="animate-spin text-black" />
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}

      {!loading && !error && jobs.length === 0 && (
        <p className="py-10 text-center text-gray-500">No jobs found.</p>
      )}

      {!loading && !error && jobs.length > 0 && (
        <div className="flex flex-col gap-3">
          {jobs.map((job) => {
            const canArchive =
              ARCHIVABLE_STATUSES.includes(job.status) && !job.isArchived;
            // mirrors the backend rule on PATCH /api/jobs/:id
            const canEdit = !job.locked && !job.cancelled && !job.isArchived;
            const editBlockedReason = job.locked
              ? "Job is locked. Unlock it to edit"
              : "Cancelled jobs can't be edited";

            return (
              <JobCard
                key={job._id}
                job={job}
                showPartner
                footer={
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/admin/jobs/${job._id}`}
                        className={`flex min-h-11 flex-1 items-center justify-center rounded-xl border text-sm font-semibold transition ${
                          job.locked
                            ? "border-red-300 text-red-600 hover:bg-red-50"
                            : "border-gray-300 text-gray-800 hover:bg-gray-50"
                        }`}
                      >
                        View details
                      </Link>

                      {canEdit ? (
                        <Link
                          to={`/admin/jobs/${job._id}/edit`}
                          title="Edit job"
                          aria-label="Edit job"
                          className={iconButton}
                        >
                          <Pencil size={18} />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled
                          title={editBlockedReason}
                          aria-label="Edit job (not available)"
                          className={iconButton}
                        >
                          <Pencil size={18} />
                        </button>
                      )}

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
                        aria-label="Archive job"
                        className={iconButton}
                      >
                        {archivingId === job._id ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : (
                          <Archive size={18} />
                        )}
                      </button>
                    </div>

                    {confirmArchiveId === job._id && canArchive && (
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2">
                        <span className="text-sm text-black">
                          Archive this job?
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmArchiveId(null)}
                            className="min-h-10 rounded-lg px-3 text-sm text-gray-600 transition hover:bg-gray-100"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchive(job._id)}
                            className="min-h-10 rounded-lg bg-black px-3 text-sm font-semibold text-white transition hover:bg-gray-800"
                          >
                            Yes, archive
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                }
              />
            );
          })}
        </div>
      )}

      {!loading && !error && totalPages > 1 && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <Button
            type="button"
            tone="secondary"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            Previous
          </Button>
          <span className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            type="button"
            tone="secondary"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
