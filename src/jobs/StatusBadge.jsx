const COLORS = {
  Created: "bg-gray-100 text-gray-700",
  Assigned: "bg-blue-100 text-blue-700",
  PickedUp: "bg-purple-100 text-purple-700",
  AtOffice: "bg-indigo-100 text-indigo-700",
  Dispatched: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700",
};

const LABELS = {
  PickedUp: "Picked up",
  AtOffice: "At office",
};

const StatusBadge = ({ status }) => (
  <span
    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
      COLORS[status] || "bg-gray-100 text-gray-700"
    }`}
  >
    {LABELS[status] || status}
  </span>
);

export default StatusBadge;
