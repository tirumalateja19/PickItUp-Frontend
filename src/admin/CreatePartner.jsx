import { useState } from "react";
import { User, Lock, Phone } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import TemporaryPasswordCard from "./TemporaryPasswordCard";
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
  password: "", // optional: left empty, the server generates a temporary password
  contactNumber: "",
};

const CreatePartner = () => {
  const [formData, setFormData] = useState(initialForm);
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
      <FormPage title="Partner created" backTo="/admin/partners" backLabel="Partners">
        <FormSection title="Share the login details">
          <TemporaryPasswordCard {...created} />
        </FormSection>
        <Button
          type="button"
          tone="secondary"
          block
          onClick={() => setCreated(null)}
        >
          Create another partner
        </Button>
      </FormPage>
    );
  }

  return (
    <FormPage
      title="Create partner"
      subtitle="The partner picks their own password the first time they log in."
      backTo="/admin/partners"
      backLabel="Partners"
    >
      {error && <FormError>{error}</FormError>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormSection title="Partner details">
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
          <PasswordField
            label="Temporary password"
            name="password"
            optional
            icon={Lock}
            value={formData.password}
            onChange={handleChange}
            minLength={8}
            autoComplete="new-password"
            placeholder="Leave empty to generate one"
            hint="If you type one, use 8+ characters with upper and lower case, a number and a symbol."
          />
        </FormSection>

        <StickyActions>
          <Button
            type="submit"
            block
            loading={submitting}
            loadingText="Creating..."
          >
            Create partner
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

export default CreatePartner;
