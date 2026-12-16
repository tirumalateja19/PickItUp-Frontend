import { useState } from "react";
import { User, Lock, Phone } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import {
  Button,
  FormError,
  FormPage,
  FormSection,
  PasswordField,
  StickyActions,
  TextField,
} from "../components/form";

const initialForm = {
  userName: "",
  password: "",
  confirmPassword: "",
  contactNumber: "",
};

const CreateAdmin = () => {
  const [formData, setFormData] = useState(initialForm);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const { data } = await api.post("/api/admin/create-admin", {
        userName: formData.userName,
        password: formData.password,
        contactNumber: formData.contactNumber,
      });

      toast.success(data.message || "Admin created successfully");
      resetForm();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create admin");
    } finally {
      setSubmitting(false);
    }
  };

  const passwordsMatch =
    formData.confirmPassword && formData.password === formData.confirmPassword;

  const passwordsDontMatch =
    formData.confirmPassword && formData.password !== formData.confirmPassword;

  return (
    <FormPage
      title="Create admin"
      subtitle="Another admin gets full access. They must change the password at first login."
    >
      {error && <FormError>{error}</FormError>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormSection title="Admin details">
          <TextField
            label="Username"
            name="userName"
            icon={User}
            value={formData.userName}
            onChange={handleChange}
            required
            autoComplete="off"
            autoCapitalize="none"
            placeholder="Letters, numbers or dash"
            pattern="[A-Za-z][A-Za-z0-9\\-]*"
            minLength={3}
            maxLength={30}
            title="Only letters, numbers or dash"
          />
          <TextField
            label="Contact number"
            name="contactNumber"
            type="tel"
            inputMode="tel"
            icon={Phone}
            value={formData.contactNumber}
            onChange={handleChange}
            required
            autoComplete="off"
            placeholder="Mobile number"
          />
        </FormSection>

        <FormSection title="Temporary password">
          <PasswordField
            label="Password"
            name="password"
            icon={Lock}
            value={formData.password}
            onChange={handleChange}
            required
            minLength={8}
            autoComplete="new-password"
            hint="8+ characters with upper and lower case, a number and a symbol."
          />
          <div>
            <PasswordField
              label="Confirm password"
              name="confirmPassword"
              icon={Lock}
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              autoComplete="new-password"
            />
            {passwordsMatch && (
              <p className="mt-1.5 text-xs text-green-700">Passwords match.</p>
            )}
            {passwordsDontMatch && (
              <p className="mt-1.5 text-xs text-red-600">
                Passwords do not match.
              </p>
            )}
          </div>
        </FormSection>

        <StickyActions>
          <Button
            type="submit"
            block
            loading={submitting}
            loadingText="Creating..."
          >
            Create admin
          </Button>
          <Button
            type="button"
            tone="secondary"
            block
            onClick={resetForm}
            disabled={submitting}
          >
            Clear
          </Button>
        </StickyActions>
      </form>
    </FormPage>
  );
};

export default CreateAdmin;
