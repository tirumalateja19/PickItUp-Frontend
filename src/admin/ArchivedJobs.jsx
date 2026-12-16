import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArchiveRestore, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import JobCard from "../jobs/JobCard";
import JobFilters from "../jobs/JobFilters";
import { Button, SelectField, TextField } from "../components/form";

const ArchivedJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filter state
  const [assignedToFilter, setAssignedToFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [clientNameFilter, setClientNameFilter] = useState("");

  const [confirmUnarchiveId, setConfirmUnarchiveId] = useState(null);
  const [unarchivingId, setUnarchivingId] = useState(null);

  const [partners, setPartners] = useState([]);
  const [partnersLoading, setPartnersLoading] = useState(true);

  // 1. Debounce Search & Reset Page
  useEffect(() => {
    const timer = setTimeout(() => {
      setClientNameFilter(searchInput);
      setCurrentPage(1); // Reset to page 1 on new search
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // 2. Fetch Partners for the dropdown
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

  // 3. Fetch Jobs with standard pagination
  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = { page: currentPage, limit: 10 };
        if (assignedToFilter) params.assignedToId = assignedToFilter;
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
        if (clientNameFilter) params.clientName = clientNameFilter;

        const response = await api.get("/api/jobs/archived", { params });
        setJobs(response.data.jobs);
        setTotalPages(response.data.totalPages);
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to load jobs");
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, [assignedToFilter, fromDate, toDate, clientNameFilter, currentPage]);

  const handleUnarchive = async (jobId) => {
    setUnarchivingId(jobId);
    try {
      const response = await api.patch(`/api/jobs/${jobId}/unarchive`);
      toast.success(response.data.message || "Job unarchived");
      setJobs((prev) => prev.filter((job) => job._id !== jobId));
      // Optional: If you unarchive the last item on a page > 1, you might want to adjust currentPage
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to unarchive job");
    } finally {
      setUnarchivingId(null);
      setConfirmUnarchiveId(null);
    }
  };

  const chips = [];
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
    setAssignedToFilter("");
    setFromDate("");
    setToDate("");
    setCurrentPage(1);
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      <JobFilters
        search={searchInput}
        onSearch={setSearchInput}
        chips={chips}
        open={filtersOpen}
        onToggle={() => setFiltersOpen((o) => !o)}
        footer={
          chips.length > 0 && (
            <Button type="button" tone="secondary" onClick={clearAllFilters}>
              Clear filters
            </Button>
          )
        }
      >
        <SelectField
          label="Assigned to"
          name="assignedToFilter"
          className="col-span-2"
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
        <p className="py-10 text-center text-gray-500">No archived jobs.</p>
      )}

      {!loading && !error && jobs.length > 0 && (
        <div className="flex flex-col gap-3">
          {jobs.map((job) => (
            <JobCard
              key={job._id}
              job={job}
              showPartner
              footer={
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/admin/jobs/${job._id}`}
                      className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-gray-300 text-sm font-semibold text-gray-800 transition hover:bg-gray-50"
                    >
                      View details
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmUnarchiveId(
                          confirmUnarchiveId === job._id ? null : job._id,
                        )
                      }
                      disabled={unarchivingId === job._id}
                      title="Unarchive job"
                      aria-label="Unarchive job"
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-gray-300 text-gray-600 transition hover:bg-gray-50 hover:text-black disabled:opacity-40"
                    >
                      {unarchivingId === job._id ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <ArchiveRestore size={18} />
                      )}
                    </button>
                  </div>

                  {confirmUnarchiveId === job._id && (
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2">
                      <span className="text-sm text-black">
                        Unarchive this job?
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmUnarchiveId(null)}
                          className="min-h-10 rounded-lg px-3 text-sm text-gray-600 transition hover:bg-gray-100"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUnarchive(job._id)}
                          className="min-h-10 rounded-lg bg-black px-3 text-sm font-semibold text-white transition hover:bg-gray-800"
                        >
                          Yes, unarchive
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              }
            />
          ))}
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

export default ArchivedJobs;
