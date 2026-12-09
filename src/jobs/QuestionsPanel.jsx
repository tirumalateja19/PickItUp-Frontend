import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Loader2, Send } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";
import QuestionBadge from "./QuestionBadge";

const formatWhen = (value) =>
  new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const Messages = ({ messages, role }) => (
  <div className="flex flex-col gap-3">
    {messages.map((m, i) => {
      const mine = m.by === role;
      return (
        <div
          key={i}
          className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
        >
          <div
            className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${
              mine ? "bg-black text-white" : "bg-gray-100 text-black"
            }`}
          >
            {m.text}
          </div>
          <span className="mt-0.5 text-[11px] text-gray-500">
            {m.byName} · {formatWhen(m.at)}
          </span>
        </div>
      );
    })}
  </div>
);

// The conversation about one job. The partner raises a question, the admin replies,
// and the partner can ask again until it is resolved.
const QuestionsPanel = ({ jobId }) => {
  const { user } = useAuth();
  const role = user.role;

  const [threads, setThreads] = useState(null);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      setError("");
      try {
        const { data } = await api.get(`/api/jobs/${jobId}/questions`);
        if (!ignore) setThreads(data.questions);
      } catch (err) {
        if (!ignore) {
          setError(err?.response?.data?.message || "Could not load the questions");
        }
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [jobId, attempt]);

  if (error) {
    return (
      <p className="text-sm text-red-600">
        {error}{" "}
        <button
          type="button"
          onClick={() => setAttempt((a) => a + 1)}
          className="font-semibold underline"
        >
          Try again
        </button>
      </p>
    );
  }
  if (!threads) {
    return (
      <div className="flex justify-center py-4">
        <Loader2 size={22} className="animate-spin text-gray-500" />
      </div>
    );
  }

  const active = threads.find((t) => t.status !== "resolved");
  const earlier = threads.filter((t) => t.status === "resolved");

  const putThread = (updated) =>
    setThreads((prev) =>
      prev.some((t) => t._id === updated._id)
        ? prev.map((t) => (t._id === updated._id ? updated : t))
        : [updated, ...prev],
    );

  const handleSend = async (e) => {
    e.preventDefault();
    const message = text.trim();
    if (!message) return;

    setSending(true);
    try {
      const { data } = active
        ? await api.post(`/api/questions/${active._id}/messages`, { text: message })
        : await api.post(`/api/jobs/${jobId}/questions`, { text: message });
      putThread(data.question);
      setText("");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not send");
      // e.g. someone else already raised or resolved it: show the current state
      if (err?.response?.status === 409) setAttempt((a) => a + 1);
    } finally {
      setSending(false);
    }
  };

  const handleResolve = async () => {
    setResolving(true);
    try {
      const { data } = await api.patch(`/api/questions/${active._id}/resolve`);
      putThread(data.question);
      toast.success("Marked as resolved");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not resolve");
    } finally {
      setResolving(false);
    }
  };

  // what the box says depends on whose turn it is
  const composer = !active
    ? { label: "Ask the admin about this job", placeholder: "Write your question...", button: "Ask question" }
    : role === "admin"
      ? { label: "Reply", placeholder: "Write your reply...", button: "Reply" }
      : active.status === "answered"
        ? { label: "Ask again", placeholder: "Write your follow-up...", button: "Send" }
        : { label: "Add more details", placeholder: "Add anything else the admin should know...", button: "Send" };

  const canWrite = active || role === "partner";

  return (
    <div className="flex flex-col gap-4">
      {active && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <QuestionBadge status={active.status} role={role} />
            <button
              type="button"
              onClick={handleResolve}
              disabled={resolving}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-semibold text-black transition hover:bg-gray-50 disabled:opacity-50"
            >
              {resolving ? "Resolving..." : "Mark resolved"}
            </button>
          </div>
          <Messages messages={active.messages} role={role} />
        </div>
      )}

      {!active && role === "admin" && (
        <p className="text-sm text-gray-500">No open question on this job.</p>
      )}

      {canWrite && (
        <form onSubmit={handleSend} className="flex flex-col gap-2">
          <label
            htmlFor={`question-${jobId}`}
            className="text-sm font-medium text-gray-700"
          >
            {composer.label}
          </label>
          <textarea
            id={`question-${jobId}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder={composer.placeholder}
            className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-3 text-base outline-none transition focus:border-black"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-gray-400">{text.length}/1000</span>
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-black px-5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
              {composer.button}
            </button>
          </div>
        </form>
      )}

      {earlier.length > 0 && (
        <div className="border-t border-gray-200 pt-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Earlier questions
          </p>
          <div className="flex flex-col gap-2">
            {earlier.map((t) => (
              <details
                key={t._id}
                className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2"
              >
                <summary className="cursor-pointer text-sm text-gray-700">
                  {formatWhen(t.createdAt)} · {t.messages[0]?.text.slice(0, 60)}
                  {t.messages[0]?.text.length > 60 ? "..." : ""}
                </summary>
                <div className="mt-3">
                  <Messages messages={t.messages} role={role} />
                  <p className="mt-2 text-xs text-gray-500">
                    Resolved by {t.resolvedByName} on {formatWhen(t.resolvedAt)}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionsPanel;
