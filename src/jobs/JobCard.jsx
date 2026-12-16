import { Lock, MapPin, UserRound } from "lucide-react";
import StatusBadge from "./StatusBadge";

const OPEN_STATUSES = ["Created", "Assigned", "PickedUp", "AtOffice"];

const formatDay = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      })
    : "";

// One job in a list. The buttons go in `footer`, so the admin and the partner can
// have different actions on the same card.
const JobCard = ({ job, showPartner = false, footer }) => {
  const details = [
    job.approxWeight ? `${job.approxWeight} kg` : "",
    job.networkName,
    formatDay(job.createdAt),
  ].filter(Boolean);
  const paymentPending =
    OPEN_STATUSES.includes(job.status) && job.paymentStatus !== "paid";

  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 truncate text-base font-semibold capitalize text-black">
          {job.clientName}
        </h3>
        <div className="flex shrink-0 items-center gap-1.5">
          {job.locked && (
            <Lock size={14} className="text-red-600" aria-label="Locked" />
          )}
          <StatusBadge status={job.status} />
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
        {job.clientCity && (
          <span className="flex min-w-0 items-center gap-1.5">
            <MapPin size={14} className="shrink-0 text-gray-400" />
            <span className="truncate">{job.clientCity}</span>
          </span>
        )}
        {showPartner && (
          <span className="flex min-w-0 items-center gap-1.5">
            <UserRound size={14} className="shrink-0 text-gray-400" />
            <span className="truncate capitalize">
              {job.assignedTo || "Unassigned"}
            </span>
          </span>
        )}
      </div>

      {(details.length > 0 || paymentPending) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {details.length > 0 && (
            <span className="text-sm text-gray-500">{details.join(" · ")}</span>
          )}
          {paymentPending && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              Payment pending
            </span>
          )}
        </div>
      )}

      {footer && <div className="mt-3">{footer}</div>}
    </article>
  );
};

export default JobCard;
