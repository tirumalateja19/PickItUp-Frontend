import { useState } from "react";
import {
  User,
  Lock,
  Phone,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import TemporaryPasswordCard from "./TemporaryPasswordCard";

const initialForm = {
  userName: "",
  password: "", // optional: left empty, the server generates a temporary password
  contactNumber: "",
};

const CreatePartner = () => {
  const [formData, setFormData] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // set after creating: the temporary password is shown once, then forgotten
  const [created, setCreated] = useState(null);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (error) setError("");
  };

  const resetForm = () => {
    setFormData(initialForm);
    setError("");
    setShowPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitting(true);

    try {
      const { data } = await api.post("/api/admin/create-partner", {
        userName: formData.userName,
        password: formData.password || undefined,
        contactNumber: formData.contactNumber,
      });

      toast.success("Partner created");
      setCreated({
        userName: data.partner.userName,
        contactNumber: data.partner.contactNumber,
        temporaryPassword: data.temporaryPassword,
      });
      resetForm();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create partner");
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <div className="mt-12 flex justify-center px-4">
        <div className="w-full max-w-md space-y-5 rounded-2xl border border-gray-200 bg-white p-8 shadow-lg">
          <h2 className="text-center text-3xl font-bold text-gray-800">
            Partner Created
          </h2>
          <TemporaryPasswordCard {...created} />
          <button
            type="button"
            onClick={() => setCreated(null)}
            className="w-full rounded-lg border border-gray-300 bg-white py-3 font-semibold text-gray-700 transition hover:bg-gray-100"
          >
            Create another partner
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-12 flex justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-lg">
        <h2 className="mb-6 text-center text-3xl font-bold text-gray-800">
          Create Partner
        </h2>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Username
            </label>
            <div className="relative">
              <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                name="userName"
                value={formData.userName}
                onChange={handleChange}
                required
                placeholder="Enter username"
                pattern="[A-Za-z][A-Za-z0-9\\-]*"
                minLength={3}
                maxLength={30}
                title="Only letters, numbers or dash"
                className="w-full rounded-lg border border-gray-300 py-3 pl-11 pr-4 outline-none transition focus:border-black"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Temporary Password (optional)
            </label>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Leave empty to generate one"
                minLength={8}
                autoComplete="new-password"
                className="w-full rounded-lg border border-gray-300 py-3 pl-11 pr-11 outline-none transition focus:border-black"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-black"
              >
                {showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              The partner must change it at first login. If you type one, use
              8+ characters with upper and lower case, a number and a symbol.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Contact Number
            </label>
            <div className="relative">
              <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="tel"
                name="contactNumber"
                value={formData.contactNumber}
                onChange={handleChange}
                required
                placeholder="Enter contact number"
                className="w-full rounded-lg border border-gray-300 py-3 pl-11 pr-4 outline-none transition focus:border-black"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="submit"
              disabled={submitting}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-black py-3 font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin"/>
                  Creating...
                </>
              ) : (
                "Create Partner"
              )}
            </button>

            <button
              type="button"
              onClick={resetForm}
              disabled={submitting}
              className="flex-1 rounded-lg border border-gray-300 bg-white py-3 font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-60"
            >
              Clear
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePartner;
