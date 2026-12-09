import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Loader2 } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";
import { ADMIN_LINKS, PARTNER_LINKS } from "../components/navLinks";
import StatusBadge from "./StatusBadge";

const formatLongDate = (ymd) =>
  ymd
    ? new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

const formatShortDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      })
    : "";

// Counts shown on top. Tiles with a link open the job list already filtered.
const statsFor = (role, summary) => {
  const list = `/${role}/jobs`;
  const { byStatus } = summary;
  const items = [
    { label: "Today's jobs", value: summary.createdToday },
    {
      label: "To pick up",
      value: byStatus.Assigned,
      to: `${list}?status=Assigned`,
    },
    {
      label: "Picked up",
      value: byStatus.PickedUp,
      to: `${list}?status=PickedUp`,
    },
    {
      label: "At office",
      value: byStatus.AtOffice,
      to: `${list}?status=AtOffice`,
    },
  ];
  if (role === "admin") {
    items.push({
      label: "Awaiting payment",
      value: summary.awaitingPayment,
      to: `${list}?status=Open&payment=pending`,
      warn: summary.awaitingPayment > 0,
    });
  }
  // admin: questions waiting for a reply; partner: replies waiting for them
  const questions = summary.questions ?? 0;
  items.push({
    label: role === "admin" ? "Questions to answer" : "Replies received",
    value: questions,
    to: `/${role}/questions?status=${role === "admin" ? "open" : "answered"}`,
    warn: questions > 0,
  });
  items.push({
    label: "Dispatched",
    value: byStatus.Dispatched,
    to: `${list}?status=Completed`,
  });
  return items;
};

const StatCard = ({ label, value, to, warn }) => {
  const className = `block rounded-xl border p-4 ${
    warn ? "border-amber-200 bg-amber-50" : "border-gray-200 bg-white"
  } ${to ? "transition hover:shadow-md active:scale-[0.98]" : ""}`;
  const body = (
    <>
      <p className="text-3xl font-bold text-black">{value}</p>
      <p className="mt-1 text-sm text-gray-600">{label}</p>
    </>
  );
  return to ? (
    <Link to={to} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
};

const Home = () => {
  const { user } = useAuth();
  const role = user.role;
  const links = (role === "admin" ? ADMIN_LINKS : PARTNER_LINKS).filter(
    (l) => !l.to.endsWith("/dashboard"),
  );

  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      setError("");
      try {
        const { data } = await api.get("/api/summary");
        if (!ignore) setSummary(data);
      } catch (err) {
        if (!ignore) {
          setError(err?.response?.data?.message || "Could not load the dashboard");
        }
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [attempt]);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold capitalize text-black">
          Hello, {user.userName}
        </h2>
        {summary && (
          <p className="mt-1 text-sm text-gray-500">
            {formatLongDate(summary.today)}
          </p>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((a) => a + 1)}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {!summary && !error && (
        <div className="flex justify-center py-10">
          <Loader2 size={32} className="animate-spin text-black" />
        </div>
      )}

      {summary && (
        <>
          <section>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
              Jobs at a glance
            </h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {statsFor(role, summary).map((item) => (
                <StatCard key={item.label} {...item} />
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
              Go to
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {links.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white p-3 text-center transition hover:bg-gray-50 active:scale-[0.98]"
                >
                  <Icon size={24} className="text-gray-700" />
                  <span className="text-sm font-medium text-black">{label}</span>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                Recent jobs
              </h3>
              <Link
                to={`/${role}/jobs`}
                className="text-sm font-semibold text-black underline-offset-2 hover:underline"
              >
                See all
              </Link>
            </div>

            {summary.recent.length === 0 ? (
              <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500">
                No jobs yet.
              </p>
            ) : (
              <div className="grid gap-2">
                {summary.recent.map((job) => (
                  <Link
                    key={job._id}
                    to={`/${role}/jobs/${job._id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-3 transition hover:bg-gray-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold capitalize text-black">
                        {job.clientName}
                      </p>
                      <p className="truncate text-xs text-gray-500">
                        {[job.clientCity, formatShortDate(job.createdAt)]
                          .filter(Boolean)
                          .join(" · ")}
                        {job.assignedTo ? ` · ${job.assignedTo}` : ""}
                      </p>
                    </div>
                    <StatusBadge status={job.status} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Home;
