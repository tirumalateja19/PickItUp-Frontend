const STYLES = {
  open: "bg-amber-100 text-amber-800",
  answered: "bg-blue-100 text-blue-700",
  resolved: "bg-gray-100 text-gray-600",
};

// The same status reads differently for each side of the conversation.
const LABELS = {
  admin: { open: "Needs reply", answered: "Answered", resolved: "Resolved" },
  partner: {
    open: "Waiting for reply",
    answered: "Reply received",
    resolved: "Resolved",
  },
};

const QuestionBadge = ({ status, role }) => (
  <span
    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
      STYLES[status] || STYLES.resolved
    }`}
  >
    {(LABELS[role] || LABELS.admin)[status] || status}
  </span>
);

export default QuestionBadge;
