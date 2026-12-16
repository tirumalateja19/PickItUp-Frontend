// A form field with its label always visible (a placeholder disappears once you type,
// which makes a filled-in form hard to read). Used by the older forms.
const Field = ({ label, htmlFor, hint, className = "", children }) => (
  <div className={`min-w-0 ${className}`}>
    <label
      htmlFor={htmlFor}
      className="mb-1 block text-xs font-medium text-gray-600"
    >
      {label}
    </label>
    {children}
    {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
  </div>
);

export default Field;
