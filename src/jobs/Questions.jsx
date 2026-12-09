import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Loader2 } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";
import QuestionBadge from "./QuestionBadge";

const FILTERS = [
  { value: "active", label: "Active" },
  { value: "open", label: "Needs reply" },
  { value: "answered", label: "Answered" },
  { value: "resolved", label: "Resolved" },
];

const timeAgo = (value) => {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
};

// Every question the person can see. Opens the job, where the conversation is.
const Questions = () => {
  const { user } = useAuth();
  const role = user.role;
  const [searchParams, setSearchParams] = useSearchParams();

  const requested = searchParams.get("status");
  const status = FILTERS.some((f) => f.value === requested) ? requested : "active";

  const [page, setPage] = useState(1);
  const [questions, setQuestions] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/api/questions", {
          params: { status, page, limit: 20 },
        });
        if (ignore) return;
        setQuestions((prev) =>
          page === 1 ? data.questions : [...prev, ...data.questions],
        );
        setTotalPages(data.totalPages);
      } catch (err) {
        if (!ignore) {
          setError(err?.response?.data?.message || "Could not load the questions");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [status, page]);

  const chooseFilter = (value) => {
    setPage(1);
    setSearchParams(value === "active" ? {} : { status: value });
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => chooseFilter(f.value)}
            className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition ${
              status === f.value
                ? "border-black bg-black text-white"
                : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {!loading && !error && questions.length === 0 && (
        <p className="mt-8 text-center text-gray-500">No questions here.</p>
      )}

      <div className="mt-4 grid gap-3">
        {questions.map((q) => {
          const last = q.messages?.[q.messages.length - 1];
          return (
            <Link
              key={q._id}
              to={`/${role}/jobs/${q.jobId}`}
              className="block rounded-xl border border-gray-200 bg-white p-4 transition hover:bg-gray-50"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold capitalize text-black">
                    {q.clientName || "Job"}
                  </p>
                  {role === "admin" && (
                    <p className="text-xs text-gray-500">from {q.partnerName}</p>
                  )}
                </div>
                <QuestionBadge status={q.status} role={role} />
              </div>
              {last && (
                <p className="mt-2 line-clamp-2 text-sm text-gray-600">
                  <span className="font-medium text-gray-800">
                    {last.byName}:
                  </span>{" "}
                  {last.text}
                </p>
              )}
              <p className="mt-2 text-xs text-gray-400">
                {q.messageCount} {q.messageCount === 1 ? "message" : "messages"} ·{" "}
                {timeAgo(q.lastMessageAt)}
              </p>
            </Link>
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

export default Questions;
