import { useState } from "react";
import toast from "react-hot-toast";
import { Check, Circle, Eye, EyeOff, Loader2 } from "lucide-react";
import { useNavigate } from "react-router";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";

const initialForm = { oldPassword: "", password: "", confirmPassword: "" };

// The server's password rule, shown as a checklist that ticks as the person types.
const RULES = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "An upper-case letter", test: (p) => /[A-Z]/.test(p) },
  { label: "A lower-case letter", test: (p) => /[a-z]/.test(p) },
  { label: "A number", test: (p) => /\d/.test(p) },
  { label: "A symbol, like @ # !", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

const PasswordField = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  autoFocus,
}) => {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-medium text-gray-700"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          required
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="w-full rounded-lg border border-gray-300 bg-white py-3 pl-3 pr-12 text-base outline-none transition focus:border-black"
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
    </div>
  );
};

const ChangePassword = () => {
  const { user, refresh, logout } = useAuth();
  const navigate = useNavigate();
  // true while the person is still using a temporary password given by an admin
  const forced = Boolean(user?.mustChangePassword);

  const [formData, setFormData] = useState(initialForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError("");
  };

  const { oldPassword, password, confirmPassword } = formData;
  const rulesMet = RULES.every((r) => r.test(password));
  const passwordsMatch = confirmPassword !== "" && password === confirmPassword;
  const passwordsDontMatch = confirmPassword !== "" && password !== confirmPassword;
  const samePassword = oldPassword !== "" && oldPassword === password;
  const canSubmit =
    oldPassword !== "" && rulesMet && passwordsMatch && !samePassword && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.patch("/api/auth/change-password", {
        oldPassword,
        password,
      });
      toast.success(data.message || "Password updated successfully");
      setFormData(initialForm);

      if (forced) {
        // the server has cleared the temporary-password flag; read it again and go on
        const refreshed = await refresh();
        navigate(
          refreshed?.role === "admin" ? "/admin/dashboard" : "/partner/dashboard",
          { replace: true },
        );
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Could not update the password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md py-2 sm:py-8">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-8">
        <h2 className="text-2xl font-bold text-black">
          {forced ? "Set a new password" : "Change password"}
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {forced
            ? "You signed in with a temporary password. Choose your own to continue."
            : "Enter your current password, then choose a new one."}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <PasswordField
            id="oldPassword"
            label={forced ? "Temporary password" : "Current password"}
            value={oldPassword}
            onChange={handleChange}
            placeholder={forced ? "The one you were given" : "Current password"}
            autoComplete="current-password"
            autoFocus
          />

          <div>
            <PasswordField
              id="password"
              label="New password"
              value={password}
              onChange={handleChange}
              placeholder="New password"
              autoComplete="new-password"
            />
            <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
              {RULES.map((rule) => {
                const met = rule.test(password);
                return (
                  <li
                    key={rule.label}
                    className={`flex items-center gap-2 text-xs ${
                      met ? "text-green-700" : "text-gray-500"
                    }`}
                  >
                    {met ? <Check size={14} /> : <Circle size={14} />}
                    {rule.label}
                  </li>
                );
              })}
            </ul>
            {samePassword && (
              <p className="mt-2 text-xs text-red-600">
                The new password must be different from the old one.
              </p>
            )}
          </div>

          <div>
            <PasswordField
              id="confirmPassword"
              label="Confirm new password"
              value={confirmPassword}
              onChange={handleChange}
              placeholder="Type it again"
              autoComplete="new-password"
            />
            {passwordsDontMatch && (
              <p className="mt-2 text-xs text-red-600">Passwords do not match.</p>
            )}
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-black text-base font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting && <Loader2 size={18} className="animate-spin" />}
            {submitting ? "Updating..." : "Update password"}
          </button>

          {forced && (
            <button
              type="button"
              onClick={() => logout()}
              className="min-h-11 w-full text-center text-sm font-semibold text-gray-600 hover:text-black"
            >
              Sign out
            </button>
          )}
        </form>
      </div>
    </div>
  );
};

export default ChangePassword;
