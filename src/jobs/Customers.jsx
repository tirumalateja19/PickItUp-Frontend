import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  ChevronDown,
  Loader2,
  MapPin,
  PackagePlus,
  Phone,
  Search,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";

const STATUS_BADGE_COLOR = {
  Created: "bg-gray-100 text-gray-700",
  Assigned: "bg-blue-100 text-blue-700",
  PickedUp: "bg-purple-100 text-purple-700",
  AtOffice: "bg-indigo-100 text-indigo-700",
  Dispatched: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700",
};

const STATUS_LABEL = {
  PickedUp: "Picked up",
  AtOffice: "At office",
};

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

const StatusBadge = ({ status }) => (
  <span
    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
      STATUS_BADGE_COLOR[status] || "bg-gray-100 text-gray-700"
    }`}
  >
    {STATUS_LABEL[status] || status}
  </span>
);

const weightText = (job) => {
  if (job.weight) return `${job.weight.toFixed(2)} kg`;
  if (job.approxWeight) return `≈ ${job.approxWeight} kg`;
  return "";
};

// One customer's parcels, newest first. Each row opens the job.
const ParcelList = ({ state, role }) => {
  if (!state || state.loading) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 size={22} className="animate-spin text-gray-500" />
      </div>
    );
  }
  if (state.error) {
    return <p className="py-3 text-sm text-red-600">{state.error}</p>;
  }
  if (state.jobs.length === 0) {
    return <p className="py-3 text-sm text-gray-500">No parcels.</p>;
  }

  return (
    <div className="grid gap-2">
      {state.jobs.map((job) => {
        const details = [
          weightText(job),
          job.boxes ? `${job.boxes} ${job.boxes === 1 ? "box" : "boxes"}` : "",
          job.networkName,
        ].filter(Boolean);

        return (
          <Link
            key={job._id}
            to={`/${role}/jobs/${job._id}`}
            className="block rounded-lg border border-gray-200 bg-white p-3 transition hover:bg-gray-50"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-black">
                {formatDate(job.createdAt)}
              </span>
              <StatusBadge status={job.status} />
            </div>
            {details.length > 0 && (
              <p className="mt-1 text-sm text-gray-600">{details.join(" · ")}</p>
            )}
            {role === "admin" && (
              <p className="mt-1 text-xs text-gray-500">
                {job.assignedTo ? `${job.assignedTo} · ` : ""}
                {job.paymentStatus === "paid"
                  ? `Paid${job.price && job.price !== "0" ? ` ₹${job.price}` : ""}`
                  : "Payment pending"}
                {job.isArchived ? " · Archived" : ""}
              </p>
            )}
          </Link>
        );
      })}
    </div>
  );
};

const Customers = () => {
  const { user } = useAuth();
  const role = user.role;
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [customers, setCustomers] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [openPhone, setOpenPhone] = useState(null);
  const [parcels, setParcels] = useState({}); // phone -> { loading, jobs, error }

  // wait until typing stops before searching
  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/api/customers", {
          params: { search: debounced, page, limit: 20 },
        });
        if (ignore) return;
        setCustomers((prev) =>
          page === 1 ? data.customers : [...prev, ...data.customers],
        );
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
      } catch (err) {
        if (!ignore) {
          setError(err?.response?.data?.message || "Could not load customers");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [debounced, page]);

  const toggleParcels = async (phone) => {
    if (openPhone === phone) {
      setOpenPhone(null);
      return;
    }
    setOpenPhone(phone);
    if (parcels[phone]?.jobs) return; // already loaded

    setParcels((prev) => ({ ...prev, [phone]: { loading: true } }));
    try {
      const { data } = await api.get(
        `/api/customers/${encodeURIComponent(phone)}/jobs`,
      );
      setParcels((prev) => ({ ...prev, [phone]: { jobs: data.jobs } }));
    } catch (err) {
      setParcels((prev) => ({
        ...prev,
        [phone]: {
          error: err?.response?.data?.message || "Could not load parcels",
        },
      }));
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="relative">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or number"
          className="w-full rounded-xl border border-gray-300 py-3 pl-11 pr-4 text-base outline-none transition focus:border-black"
        />
      </div>

      {!loading && !error && (
        <p className="mt-3 text-sm text-gray-500">
          {totalCount} {totalCount === 1 ? "customer" : "customers"}
        </p>
      )}

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {!loading && !error && customers.length === 0 && (
        <p className="mt-6 text-center text-gray-500">
          {debounced
            ? "No customer matches your search."
            : "No customers yet. They appear here after the first job."}
        </p>
      )}

      <div className="mt-3 grid gap-3">
        {customers.map((c) => {
          const open = openPhone === c.phone;
          return (
            <div
              key={c.phone}
              className="rounded-xl border border-gray-200 bg-white p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold capitalize text-black">
                    {c.name}
                  </p>
                  <a
                    href={`tel:${c.phone}`}
                    className="mt-1 inline-flex items-center gap-2 text-sm text-gray-700 underline-offset-2 hover:underline"
                  >
                    <Phone size={15} className="shrink-0" />
                    {c.phone}
                  </a>
                  {c.city && (
                    <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                      <MapPin size={15} className="shrink-0" />
                      <span className="truncate">{c.city}</span>
                    </p>
                  )}
                </div>
                <StatusBadge status={c.lastStatus} />
              </div>

              <p className="mt-3 text-sm text-gray-600">
                {c.jobCount} {c.jobCount === 1 ? "parcel" : "parcels"} · last
                on {formatDate(c.lastJobAt)}
              </p>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => toggleParcels(c.phone)}
                  aria-expanded={open}
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 text-sm font-semibold text-black transition hover:bg-gray-50"
                >
                  {open ? "Hide parcels" : "View parcels"}
                  <ChevronDown
                    size={16}
                    className={`transition ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {role === "admin" && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/admin/jobs/create-job", {
                        state: { customer: c },
                      })
                    }
                    className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-black text-sm font-semibold text-white transition hover:bg-gray-800"
                  >
                    <PackagePlus size={16} />
                    New job
                  </button>
                )}
              </div>

              {open && (
                <div className="mt-3">
                  <ParcelList state={parcels[c.phone]} role={role} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <Loader2 size={28} className="animate-spin text-black" />
        </div>
      )}

      {!loading && page < totalPages && (
        <button
          type="button"
          onClick={() => setPage((p) => p + 1)}
          className="mt-4 min-h-11 w-full rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          Load more
        </button>
      )}
    </div>
  );
};

export default Customers;
