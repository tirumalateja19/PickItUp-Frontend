import { useEffect, useState } from "react";
import {
  User,
  Phone,
  MapPin,
  Building2,
  Weight,
  Ship,
  Link2,
  UserCheck,
  MessageCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useLocation, useNavigate } from "react-router";
import { openWhatsApp } from "../utils/whatsapp";
import CustomerPicker from "./CustomerPicker";
import {
  Button,
  Dialog,
  FormError,
  FormPage,
  FormSection,
  SelectField,
  StickyActions,
  TextField,
} from "../components/form";

const JOBS_LIST_PATH = "/admin/jobs";

const initialForm = {
  clientName: "",
  clientNumber: "",
  clientAddress: "",
  mapLink: "",
  clientCity: "",
  approxWeight: "",
  networkName: "",
  partnerId: "",
};

// the client part of the form, taken from a saved customer
const clientFieldsOf = (c) => ({
  clientName: c.name || "",
  clientNumber: c.phone || "",
  clientAddress: c.address || "",
  clientCity: c.city || "",
  mapLink: c.mapLink || "",
});

const CreateJob = () => {
  const location = useLocation();
  // set when the admin came from the Customers page ("New job")
  const startCustomer = location.state?.customer;

  const [formData, setFormData] = useState(() =>
    startCustomer
      ? { ...initialForm, ...clientFieldsOf(startCustomer) }
      : initialForm,
  );
  const [filledFrom, setFilledFrom] = useState(startCustomer?.name || "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [partners, setPartners] = useState([]);
  const [created, setCreated] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadPartners = async () => {
      try {
        const { data } = await api.get("/api/admin/partners");
        setPartners(data.partners.filter((p) => !p.isDeactivated));
      } catch (err) {
        setError("Could not load partners", err);
      }
    };
    loadPartners();
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (error) setError("");
  };

  const resetForm = () => {
    setFormData(initialForm);
    setFilledFrom("");
    setError("");
  };

  const handleSelectCustomer = (customer) => {
    setFormData((prev) => ({ ...prev, ...clientFieldsOf(customer) }));
    setFilledFrom(customer.name);
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const { data } = await api.post("/api/jobs/new-job", formData);
      toast.success(data?.message || "Job created");
      setCreated({ job: data.jobData, partnerPhone: data.partnerPhone });
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create job");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendWhatsApp = () => {
    const ok = openWhatsApp(created.partnerPhone, created.job);
    if (!ok) toast.error("Partner has no phone number");
  };

  const handleDone = () => navigate(JOBS_LIST_PATH);

  return (
    <FormPage
      title="Create job"
      subtitle="Add the client's details and choose who picks it up."
      backTo={JOBS_LIST_PATH}
      backLabel="Jobs"
    >
      {error && <FormError>{error}</FormError>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormSection title="Client">
          <div>
            <CustomerPicker onSelect={handleSelectCustomer} />
            {filledFrom && (
              <p className="mt-2 text-sm text-green-700">
                Details filled from saved customer{" "}
                <span className="font-semibold capitalize">{filledFrom}</span>.
                Check them, then add the weight, network and partner.
              </p>
            )}
          </div>

          <TextField
            label="Client name"
            name="clientName"
            icon={User}
            value={formData.clientName}
            onChange={handleChange}
            required
            autoComplete="off"
            placeholder="Full name"
          />
          <TextField
            label="Mobile number"
            name="clientNumber"
            type="tel"
            inputMode="tel"
            maxLength={10}
            icon={Phone}
            value={formData.clientNumber}
            onChange={handleChange}
            required
            autoComplete="off"
            placeholder="10-digit number"
          />
          <TextField
            label="Area"
            name="clientCity"
            icon={Building2}
            value={formData.clientCity}
            onChange={handleChange}
            required
            autoComplete="off"
            placeholder="Locality or area"
          />
          <TextField
            label="Address"
            name="clientAddress"
            icon={MapPin}
            value={formData.clientAddress}
            onChange={handleChange}
            required
            autoComplete="off"
            placeholder="House number, street"
          />
          <TextField
            label="Google Maps link"
            name="mapLink"
            type="url"
            inputMode="url"
            optional
            icon={Link2}
            value={formData.mapLink}
            onChange={handleChange}
            placeholder="Paste the link"
          />
        </FormSection>

        <FormSection title="Parcel">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <TextField
              label="Approx weight (kg)"
              name="approxWeight"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              icon={Weight}
              value={formData.approxWeight}
              onChange={handleChange}
              required
              placeholder="0.0"
            />
            <SelectField
              label="Network"
              name="networkName"
              icon={Ship}
              value={formData.networkName}
              onChange={handleChange}
              required
            >
              <option value="">Select network</option>
              <option value="DHL">DHL</option>
              <option value="UPS">UPS</option>
              <option value="FedEx">FedEx</option>
              <option value="DPD">DPD</option>
            </SelectField>
          </div>
        </FormSection>

        <FormSection title="Pickup">
          <SelectField
            label="Assign to partner"
            name="partnerId"
            icon={UserCheck}
            value={formData.partnerId}
            onChange={handleChange}
            required
          >
            <option value="">Select partner</option>
            {partners.map((p) => (
              <option key={p._id} value={p._id}>
                {p.userName}
              </option>
            ))}
          </SelectField>
        </FormSection>

        <StickyActions>
          <Button
            type="submit"
            block
            loading={submitting}
            loadingText="Creating..."
          >
            Create job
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

      {created && (
        <Dialog title="Job assigned">
          <p className="mt-2 text-sm text-gray-600">
            Send the job details to {created.job.assignedTo} on WhatsApp.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Button type="button" tone="green" onClick={handleSendWhatsApp}>
              <MessageCircle size={18} />
              Send to WhatsApp
            </Button>
            <Button type="button" tone="secondary" onClick={handleDone}>
              Done
            </Button>
          </div>
        </Dialog>
      )}
    </FormPage>
  );
};

export default CreateJob;
