import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import toast from "react-hot-toast";
import {
  User,
  Phone,
  Search,
  Plus,
  Power,
  Loader2,
  Briefcase,
  KeyRound,
  Trash2,
  X,
} from "lucide-react";
import api from "../api/axios";
import TemporaryPasswordCard from "./TemporaryPasswordCard";

const StatusBadge = ({ isDeactivated, className = "" }) => (
  <span
    className={`shrink-0 rounded-full px-2 py-1 text-xs ${
      isDeactivated ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
    } ${className}`}
  >
    {isDeactivated ? "Deactivated" : "Active"}
  </span>
);

const AdminPartners = () => {
  const navigate = useNavigate();

  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingId, setTogglingId] = useState(null);
  const [search, setSearch] = useState("");
  const [confirmDeactivateId, setConfirmDeactivateId] = useState(null);
  const [confirmResetId, setConfirmResetId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [resettingId, setResettingId] = useState(null);
  // the new temporary password, shown once in a popup
  const [resetResult, setResetResult] = useState(null);

  useEffect(() => {
    const fetchPartners = async () => {
      setLoading(true);
      setError("");

      try {
        const { data } = await api.get("/api/admin/partners");
        setPartners(data.partners);
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to load partners");
      } finally {
        setLoading(false);
      }
    };

    fetchPartners();
  }, []);

  const filteredPartners = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return partners;

    return partners.filter(
      (partner) =>
        partner.userName.toLowerCase().includes(value) ||
        partner.contactNumber.toLowerCase().includes(value),
    );
  }, [partners, search]);

  const handleDelete = async (partner) => {
    // Asks for confirmation first: deleting cannot be undone.
    if (confirmDeleteId !== partner._id) {
      setConfirmDeleteId(partner._id);
      setConfirmDeactivateId(null);
      setConfirmResetId(null);
      return;
    }

    setDeletingId(partner._id);
    setConfirmDeleteId(null);

    try {
      const { data } = await api.delete(`/api/admin/partners/${partner._id}`);
      setPartners((prev) => prev.filter((p) => p._id !== partner._id));
      toast.success(data.message || "Partner deleted");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not delete partner");
    } finally {
      setDeletingId(null);
    }
  };

  const handleReset = async (partner) => {
    // Asks for confirmation first: it signs the partner out everywhere.
    if (confirmResetId !== partner._id) {
      setConfirmResetId(partner._id);
      setConfirmDeactivateId(null);
      setConfirmDeleteId(null);
      return;
    }

    setResettingId(partner._id);
    setConfirmResetId(null);

    try {
      const { data } = await api.post(
        `/api/admin/partners/${partner._id}/reset-password`,
      );
      setResetResult({
        userName: partner.userName,
        contactNumber: partner.contactNumber,
        temporaryPassword: data.temporaryPassword,
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not reset password");
    } finally {
      setResettingId(null);
    }
  };

  const handleToggle = async (partner) => {
    // Deactivating needs confirmation; activating doesn't.
    if (!partner.isDeactivated && confirmDeactivateId !== partner._id) {
      setConfirmDeactivateId(partner._id);
      setConfirmResetId(null);
      return;
    }

    setTogglingId(partner._id);
    setConfirmDeactivateId(null);

    try {
      const action = partner.isDeactivated ? "activate" : "deactivate";

      const { data } = await api.patch(
        `/api/admin/partners/${partner._id}/${action}`,
      );

      setPartners((prev) =>
        prev.map((p) =>
          p._id === partner._id
            ? {
                ...p,
                isDeactivated: !p.isDeactivated,
              }
            : p,
        ),
      );

      toast.success(data.message || `Partner ${action}d successfully`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="p-2">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm w-full">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            placeholder="Search by username or contact..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 outline-none transition focus:border-black"
          />
        </div>

        <Link
          to="/admin/jobs/create-partner"
          className="flex items-center justify-center gap-2 rounded-lg bg-black px-4 py-2 font-semibold text-white transition hover:bg-gray-800 shrink-0"
        >
          <Plus size={18} />
          Create Partner
        </Link>
      </div>

      {loading && (
        <div className="flex justify-center py-10">
          <Loader2 size={32} className="animate-spin text-black" />
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </div>
      )}

      {!loading && !error && filteredPartners.length === 0 && (
        <p className="text-gray-500">No partners found.</p>
      )}

      {!loading && !error && filteredPartners.length > 0 && (
        <div className="grid gap-3">
          {filteredPartners.map((partner) => (
            // Mobile: info on top, actions in a row underneath.
            // sm+: single row, info left and actions right (as before).
            <div
              key={partner._id}
              className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-3 transition hover:shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <User size={17} className="shrink-0 text-gray-700" />

                  <p className="min-w-0 truncate font-semibold capitalize text-black">
                    {partner.userName}
                  </p>

                  {/* Mobile: badge sits next to the name */}
                  <StatusBadge
                    isDeactivated={partner.isDeactivated}
                    className="ml-auto sm:hidden"
                  />
                </div>

                <div className="mt-1 flex items-center gap-2 text-sm text-gray-600">
                  <Phone size={15} className="shrink-0" />
                  <span className="truncate">{partner.contactNumber}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
                {/* Desktop: badge sits with the actions */}
                <StatusBadge
                  isDeactivated={partner.isDeactivated}
                  className="hidden sm:inline-block"
                />

                <button
                  onClick={() =>
                    navigate(`/admin/jobs?assignedToId=${partner._id}`)
                  }
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-1.5 text-sm font-semibold text-black transition hover:bg-gray-50 sm:flex-none"
                >
                  <Briefcase size={16} />
                  Jobs
                </button>

                {confirmResetId === partner._id ? (
                  <div className="flex flex-1 items-center gap-2 sm:flex-none">
                    <span className="flex-1 text-xs text-gray-600 sm:flex-none">
                      Reset password?
                    </span>
                    <button
                      onClick={() => handleReset(partner)}
                      className="rounded-lg bg-black px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-gray-800"
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => setConfirmResetId(null)}
                      className="rounded-lg bg-gray-200 px-3 py-1.5 text-xs font-semibold text-black transition hover:bg-gray-300"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleReset(partner)}
                    disabled={resettingId === partner._id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-1.5 text-sm font-semibold text-black transition hover:bg-gray-50 disabled:opacity-50 sm:flex-none"
                  >
                    {resettingId === partner._id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <KeyRound size={16} />
                    )}
                    Reset password
                  </button>
                )}

                {confirmDeactivateId === partner._id ? (
                  <div className="flex flex-1 items-center gap-2 sm:flex-none">
                    <span className="flex-1 text-xs text-gray-600 sm:flex-none">
                      Deactivate?
                    </span>
                    <button
                      onClick={() => handleToggle(partner)}
                      disabled={togglingId === partner._id}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                    >
                      Yes
                    </button>
                    <button
                      onClick={() => setConfirmDeactivateId(null)}
                      className="rounded-lg bg-gray-200 px-3 py-1.5 text-xs font-semibold text-black transition hover:bg-gray-300"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleToggle(partner)}
                    disabled={togglingId === partner._id}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition disabled:opacity-50 sm:flex-none ${
                      partner.isDeactivated
                        ? "bg-green-600 text-white hover:bg-green-700"
                        : "bg-red-600 text-white hover:bg-red-700"
                    }`}
                  >
                    {togglingId === partner._id ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <Power size={16} />
                        {partner.isDeactivated ? "Activate" : "Deactivate"}
                      </>
                    )}
                  </button>
                )}

                {confirmDeleteId === partner._id ? (
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <span className="flex-1 text-xs text-red-700 sm:flex-none">
                      Delete permanently?
                    </span>
                    <button
                      onClick={() => handleDelete(partner)}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700"
                    >
                      Yes, delete
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg bg-gray-200 px-3 py-1.5 text-xs font-semibold text-black transition hover:bg-gray-300"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleDelete(partner)}
                    disabled={deletingId === partner._id}
                    aria-label={`Delete ${partner.userName}`}
                    title="Delete partner"
                    className="flex items-center justify-center rounded-lg border border-red-200 px-3 py-1.5 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingId === partner._id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {resetResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          onClick={() => setResetResult(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-black">
                Password reset
              </h3>
              <button
                type="button"
                onClick={() => setResetResult(null)}
                aria-label="Close"
                className="rounded-full p-1 text-gray-500 hover:bg-gray-100 hover:text-black"
              >
                <X size={20} />
              </button>
            </div>
            <TemporaryPasswordCard {...resetResult} />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPartners;
