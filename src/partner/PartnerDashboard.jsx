import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Loader2 } from "lucide-react";
import api from "../api/axios";
import toast from "react-hot-toast";
import JobCard from "../jobs/JobCard";
import JobFilters from "../jobs/JobFilters";
import { Button, SelectField, TextField } from "../components/form";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "Open", label: "Open" },
  { value: "Completed", label: "Closed" },
  { value: "Assigned", label: "Assigned" },
  { value: "PickedUp", label: "Picked Up" },
  { value: "AtOffice", label: "At Office" },
  { value: "Cancelled", label: "Cancelled" },
];

const PartnerDashboard = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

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
          label="Status"
          name="statusFilter"
          className="col-span-2"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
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
          {jobs.map((job) => (
            <JobCard
              key={job._id}
              job={job}
              footer={
                <Button
                  type="button"
                  tone="secondary"
                  className={`w-full ${
                    job.locked ? "border-red-300 text-red-600 hover:bg-red-50" : ""
                  }`}
                  onClick={() => handleJobClick(job)}
                >
                  {job.locked ? "Locked" : "View details"}
                </Button>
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

export default PartnerDashboard;
