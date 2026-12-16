import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  User,
  Phone,
  MapPin,
  Building2,
  Weight,
  Ship,
  Loader2,
  Link2,
  UserCheck,
  MessageCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { openWhatsApp } from "../utils/whatsapp";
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

const EDITABLE_FIELDS = [
  "clientName",
  "clientNumber",
  "clientAddress",
  "mapLink",
  "clientCity",
  "approxWeight",
  "networkName",
];

// Everything the form can change, including the partner
const FORM_KEYS = [...EDITABLE_FIELDS, "partnerId"];

// The partner can only be changed before pickup
const PARTNER_CHANGEABLE_STATUSES = ["Created", "Assigned"];

// Pull only the editable fields out of a job, as strings the inputs can hold
const toFormValues = (job) => ({
  ...EDITABLE_FIELDS.reduce((acc, field) => {
    acc[field] = job?.[field] == null ? "" : String(job[field]);
    return acc;
  }, {}),
  partnerId: job?.assignedToId ? String(job.assignedToId) : "",
});

const EditJob = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [savedJob, setSavedJob] = useState(null);
  const [formData, setFormData] = useState(null);
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notify, setNotify] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const [jobRes, partnersRes] = await Promise.all([
          api.get(`/api/jobs/${id}`),
          api.get("/api/admin/partners"),
        ]);
        const job = jobRes.data.jobData;
        setSavedJob(job);
        setFormData(toFormValues(job));
        setPartners(partnersRes.data.partners);
      } catch (err) {
        setLoadError(err?.response?.data?.message || "Failed to load job");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError("");
  };

  const getChanges = () => {
    if (!savedJob || !formData) return {};
    const saved = toFormValues(savedJob);
    return FORM_KEYS.reduce((acc, field) => {
      if (formData[field].trim() !== saved[field].trim()) {
        acc[field] = formData[field].trim();
      }
      return acc;
    }, {});
  };

  const changes = getChanges();
  const isDirty = Object.keys(changes).length > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isDirty) {
      toast("No changes to save");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { data } = await api.patch(`/api/jobs/${id}`, changes);
      setSavedJob(data.jobData);
      setFormData(toFormValues(data.jobData));
      toast.success(data?.message || "Job updated");
      if (data.partnerPhone) {
        setNotify({ job: data.jobData, partnerPhone: data.partnerPhone });
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update job");
    } finally {
      setSaving(false);
    }
  };

  const handleResendWhatsApp = () => {
    const partner = partners.find((p) => p._id === savedJob.assignedToId);
    if (!partner) {
      toast.error("Partner not found");
      return;
    }
    if (!openWhatsApp(partner.contactNumber, savedJob)) {
      toast.error("Partner has no phone number");
    }
  };

  const handleSendWhatsApp = () => {
    if (!openWhatsApp(notify.partnerPhone, notify.job)) {
      toast.error("Partner has no phone number");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 size={32} className="animate-spin text-black" />
      </div>
    );
  }

  if (loadError) {
    return (
      <FormPage title="Edit job" backTo={JOBS_LIST_PATH} backLabel="Jobs">
        <FormError>{loadError}</FormError>
      </FormPage>
    );
  }

  const isEditable =
    !savedJob.locked && !savedJob.cancelled && !savedJob.isArchived;

  if (!isEditable) {
    return (
      <FormPage title="Edit job" backTo={JOBS_LIST_PATH} backLabel="Jobs">
        <FormSection title="This job can no longer be edited">
          <p className="text-sm text-gray-600">
            Locked, cancelled and archived jobs are read-only.
          </p>
          <Button
            type="button"
            tone="secondary"
            block
            onClick={() => navigate(JOBS_LIST_PATH)}
          >
            Back to jobs
          </Button>
        </FormSection>
      </FormPage>
    );
  }

  const canChangePartner = PARTNER_CHANGEABLE_STATUSES.includes(
    savedJob.status,
  );
  const partnerOptions = partners.filter(
    (p) => !p.isDeactivated || p._id === savedJob.assignedToId,
  );
  const holderInList = partners.some((p) => p._id === savedJob.assignedToId);

  return (
    <FormPage
      title="Edit job"
      subtitle={`Changes are saved to ${savedJob.clientName}'s job.`}
      backTo={JOBS_LIST_PATH}
      backLabel="Jobs"
    >
      {error && <FormError>{error}</FormError>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormSection title="Client">
          <TextField
            label="Client name"
            name="clientName"
            icon={User}
            value={formData.clientName}
            onChange={handleChange}
            required
            autoComplete="off"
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
          />
          <TextField
            label="Area"
            name="clientCity"
            icon={Building2}
            value={formData.clientCity}
            onChange={handleChange}
            required
            autoComplete="off"
          />
          <TextField
            label="Address"
            name="clientAddress"
            icon={MapPin}
            value={formData.clientAddress}
            onChange={handleChange}
            required
            autoComplete="off"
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
          {canChangePartner ? (
            <SelectField
              label="Assigned to"
              name="partnerId"
              icon={UserCheck}
              value={formData.partnerId}
              onChange={handleChange}
            >
              <option value="">Select partner</option>
              {savedJob.assignedToId && !holderInList && (
                <option value={String(savedJob.assignedToId)}>
                  {savedJob.assignedTo}
                </option>
              )}
              {partnerOptions.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.userName}
                </option>
              ))}
            </SelectField>
          ) : (
            <TextField
              label="Assigned to"
              name="partnerId"
              icon={UserCheck}
              value={savedJob.assignedTo || "Unassigned"}
              disabled
              readOnly
              hint="The partner can't be changed after pickup."
            />
          )}
        </FormSection>

        {isDirty && (
          <p className="text-sm text-gray-500">
            You have unsaved changes. Save them before resending on WhatsApp.
          </p>
        )}

        <StickyActions>
          <Button
            type="submit"
            block
            loading={saving}
            loadingText="Saving..."
            disabled={!isDirty}
          >
            Save changes
          </Button>
          <Button
            type="button"
            tone="green"
            block
            onClick={handleResendWhatsApp}
            disabled={
              saving ||
              isDirty ||
              !savedJob.assignedToId ||
              savedJob.assignedToRole !== "partner"
            }
            title={
              isDirty
                ? "Save your changes first, then resend"
                : "Send the saved job details to the partner"
            }
          >
            <MessageCircle size={18} />
            Resend on WhatsApp
          </Button>
        </StickyActions>
      </form>

      {notify && (
        <Dialog title="Job assigned">
          <p className="mt-2 text-sm text-gray-600">
            Send the job details to {notify.job.assignedTo} on WhatsApp.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Button type="button" tone="green" onClick={handleSendWhatsApp}>
              <MessageCircle size={18} />
              Send to WhatsApp
            </Button>
            <Button
              type="button"
              tone="secondary"
              onClick={() => setNotify(null)}
            >
              Close
            </Button>
          </div>
        </Dialog>
      )}
    </FormPage>
  );
};

export default EditJob;
