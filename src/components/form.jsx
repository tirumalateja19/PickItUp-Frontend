import { useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, ChevronDown, Eye, EyeOff, Loader2 } from "lucide-react";

// Shared pieces for the forms. Built for a phone first: one column, 48px controls,
// labels above the fields, and the main action pinned to the bottom of the screen.

const controlClass =
  "w-full min-h-12 rounded-xl border border-gray-300 bg-white text-base text-black placeholder:text-gray-400 outline-none transition focus:border-black focus:ring-2 focus:ring-black/10 disabled:bg-gray-50 disabled:text-gray-500";

export const FormPage = ({ title, subtitle, backTo, backLabel, children }) => (
  <div className="mx-auto w-full max-w-2xl pb-2">
    {backTo && (
      <Link
        to={backTo}
        className="mb-2 inline-flex min-h-10 items-center gap-1.5 text-sm text-gray-500 transition hover:text-black"
      >
        <ArrowLeft size={16} />
        {backLabel}
      </Link>
    )}
    <h1 className="text-2xl font-bold text-black">{title}</h1>
    {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
    <div className="mt-5 flex flex-col gap-4">{children}</div>
  </div>
);

export const FormSection = ({ title, hint, children }) => (
  <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
    <h2 className="text-base font-semibold text-black">{title}</h2>
    {hint && <p className="mt-0.5 text-sm text-gray-500">{hint}</p>}
    <div className="mt-4 flex flex-col gap-4">{children}</div>
  </section>
);

const FieldLabel = ({ htmlFor, optional, children }) => (
  <label
    htmlFor={htmlFor}
    className="mb-1.5 flex items-baseline justify-between text-sm font-medium text-gray-800"
  >
    <span>{children}</span>
    {optional && (
      <span className="text-xs font-normal text-gray-400">Optional</span>
    )}
  </label>
);

export const TextField = ({
  label,
  name,
  optional,
  hint,
  icon: Icon,
  className = "",
  ...inputProps
}) => (
  <div className={`min-w-0 ${className}`}>
    <FieldLabel htmlFor={name} optional={optional}>
      {label}
    </FieldLabel>
    <div className="relative">
      {Icon && (
        <Icon
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />
      )}
      <input
        id={name}
        name={name}
        {...inputProps}
        className={`${controlClass} pr-4 ${Icon ? "pl-11" : "pl-4"}`}
      />
    </div>
    {hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
  </div>
);

export const SelectField = ({
  label,
  name,
  optional,
  hint,
  icon: Icon,
  className = "",
  children,
  ...selectProps
}) => (
  <div className={`min-w-0 ${className}`}>
    <FieldLabel htmlFor={name} optional={optional}>
      {label}
    </FieldLabel>
    <div className="relative">
      {Icon && (
        <Icon
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />
      )}
      <select
        id={name}
        name={name}
        {...selectProps}
        className={`${controlClass} appearance-none pr-10 ${Icon ? "pl-11" : "pl-4"}`}
      >
        {children}
      </select>
      <ChevronDown
        size={18}
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
      />
    </div>
    {hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
  </div>
);

export const PasswordField = ({
  label,
  name,
  optional,
  hint,
  icon: Icon,
  className = "",
  ...inputProps
}) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`min-w-0 ${className}`}>
      <FieldLabel htmlFor={name} optional={optional}>
        {label}
      </FieldLabel>
      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />
        )}
        <input
          id={name}
          name={name}
          {...inputProps}
          type={visible ? "text" : "password"}
          className={`${controlClass} pr-12 ${Icon ? "pl-11" : "pl-4"}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 hover:text-black"
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>}
    </div>
  );
};

export const FormError = ({ children }) => (
  <div
    role="alert"
    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
  >
    {children}
  </div>
);

// The main buttons stay in reach at the bottom of the screen on a phone, and sit
// in the normal flow on a larger screen.
export const StickyActions = ({ children }) => (
  <div className="sticky bottom-0 z-10 -mx-3 -mb-3 mt-1 border-t border-gray-200 bg-white/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:mx-0 sm:mb-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
    <div className="flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
      {children}
    </div>
  </div>
);

const buttonBase =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
const sizeClass = (block) => (block ? "w-full sm:w-auto sm:min-w-40" : "");

const TONES = {
  primary: "bg-black text-white hover:bg-gray-800",
  green: "bg-green-600 text-white hover:bg-green-700",
  secondary: "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50",
};

export const Button = ({
  tone = "primary",
  block = false,
  loading = false,
  loadingText,
  children,
  className = "",
  ...props
}) => (
  <button
    {...props}
    disabled={props.disabled || loading}
    className={`${buttonBase} ${TONES[tone]} ${sizeClass(block)} ${className}`}
  >
    {loading ? (
      <>
        <Loader2 size={18} className="animate-spin" />
        {loadingText || children}
      </>
    ) : (
      children
    )}
  </button>
);

// A sheet that slides up from the bottom on a phone and is a centred card on a larger screen.
export const Dialog = ({ title, children }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label={title}
    className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:px-4"
  >
    <div className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-2xl sm:p-6">
      <h3 className="text-lg font-bold text-black">{title}</h3>
      {children}
    </div>
  </div>
);
