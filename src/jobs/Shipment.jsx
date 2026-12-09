import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Copy, ExternalLink, Loader2, MessageCircle } from "lucide-react";
import api from "../api/axios";
import { buildTrackingMessage, trackingUrl } from "../utils/tracking";
import { openWhatsAppText } from "../utils/whatsapp";

const NETWORKS = ["DHL", "UPS", "FedEx", "DPD"];

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-base outline-none transition focus:border-black";

const sameNetwork = (a, b) =>
  (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();

const Shipment = ({ jobData, jobId, setJobData }) => {
  const [trackingId, setTrackingId] = useState("");
  // the network picked in the dropdown (only used while changing it)
  const [networkName, setNetworkName] = useState("");
  const [changing, setChanging] = useState(false);
  const [recording, setRecording] = useState(false);
  // the recorded shipment (network + tracking ID), loaded once the job is dispatched
  const [shipment, setShipment] = useState(null);

  const dispatched = jobData.status === "Dispatched";
  // dispatching rebuilds the POD slip with the tracking details; wait for it to finish
  const slipUpdating = dispatched && jobData.podSlipStatus === "pending";

  useEffect(() => {
    if (!dispatched) return;
    let ignore = false;
    const load = async () => {
      try {
        const { data } = await api.get(`/api/jobs/${jobId}/shipment`);
        if (!ignore) setShipment(data.shipment);
      } catch {
        // the tracking details are a convenience; the dispatch itself is already done
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [dispatched, jobId]);

  useEffect(() => {
    if (!slipUpdating) return;
    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      try {
        const { data } = await api.get(`/api/jobs/${jobId}`);
        const status = data.jobData.podSlipStatus;
        if (status !== "pending") {
          setJobData(data.jobData);
          if (status === "failed") {
            toast.error("Could not update the POD slip. The earlier one is still available.");
          } else {
            toast.success("POD slip updated with the tracking details");
          }
        }
      } catch {
        // try again on the next tick
      }
      if (tries >= 20) clearInterval(timer);
    }, 3000);
    return () => clearInterval(timer);
  }, [slipUpdating, jobId, setJobData]);

  const isPaid = jobData.paymentStatus === "paid";
  const currentNetwork = jobData.networkName || "";
  // a job created without a network must have one picked here
  const choosingNetwork = changing || !currentNetwork;

  const handleRecordShipment = async (e) => {
    e.preventDefault();
    setRecording(true);
    try {
      const body = { trackingId: trackingId.trim() };
      // only sent when it differs from the job's network
      if (choosingNetwork && networkName && !sameNetwork(networkName, currentNetwork)) {
        body.networkName = networkName;
      }

      const response = await api.post(`/api/jobs/${jobId}/shipment`, body);
      toast.success(response.data.message || "Shipment recorded");

      const refreshed = await api.get(`/api/jobs/${jobId}`);
      setJobData(refreshed.data.jobData);

      setTrackingId("");
      setNetworkName("");
      setChanging(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to record shipment");
    } finally {
      setRecording(false);
    }
  };

  if (!jobData.podSlipGenerated && !dispatched) {
    return (
      <p className="text-sm text-gray-500">
        Generate the pod slip first, then record the shipment here.
      </p>
    );
  }

  if (dispatched) {
    const network = shipment?.networkName || currentNetwork;
    const link = shipment ? trackingUrl(network, shipment.trackingId) : null;

    const copyId = async () => {
      try {
        await navigator.clipboard.writeText(shipment.trackingId);
        toast.success("Tracking ID copied");
      } catch {
        toast.error("Could not copy. Select the ID and copy it by hand.");
      }
    };

    const shareOnWhatsApp = () => {
      const opened = openWhatsAppText(
        jobData.clientNumber,
        buildTrackingMessage({
          clientName: jobData.clientName,
          networkName: network,
          trackingId: shipment.trackingId,
        }),
      );
      if (!opened) toast.error("This customer has no valid phone number");
    };

    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-gray-600">
          Job has been dispatched{network ? ` via ${network}` : ""}.
        </p>

        {shipment && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="text-xs font-medium text-gray-500">Tracking ID (AWB)</p>
            <p className="mt-1 break-all font-mono text-lg font-semibold text-black">
              {shipment.trackingId}
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={shareOnWhatsApp}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 text-sm font-semibold text-white transition hover:bg-green-700"
              >
                <MessageCircle size={16} />
                Share on WhatsApp
              </button>
              <button
                type="button"
                onClick={copyId}
                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-black transition hover:bg-gray-50"
              >
                <Copy size={16} />
                Copy ID
              </button>
              {link && (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-black transition hover:bg-gray-50"
                >
                  <ExternalLink size={16} />
                  Track
                </a>
              )}
            </div>
            {!link && (
              <p className="mt-2 text-xs text-gray-500">
                No direct link for {network || "this network"}; the message gives
                the tracking ID only.
              </p>
            )}
          </div>
        )}

        {slipUpdating && (
          <p className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 size={16} className="shrink-0 animate-spin" />
            Updating the POD slip with the tracking details...
          </p>
        )}
      </div>
    );
  }

  // the job's own network is always offered, even if it is not in the usual list
  const options =
    currentNetwork && !NETWORKS.some((n) => sameNetwork(n, currentNetwork))
      ? [currentNetwork, ...NETWORKS]
      : NETWORKS;

  const startChange = () => {
    setNetworkName(currentNetwork);
    setChanging(true);
  };

  const keepNetwork = () => {
    setNetworkName("");
    setChanging(false);
  };

  return (
    <form onSubmit={handleRecordShipment} className="flex flex-col gap-4">
      {!isPaid && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Payment is pending.{" "}
          {jobData.locked
            ? "Unlock the job, record the payment, then dispatch."
            : "Record the payment in the Payment section, then dispatch."}
        </p>
      )}

      <div>
        <label
          htmlFor="trackingId"
          className="mb-1.5 block text-sm font-medium text-gray-700"
        >
          Tracking ID (AWB)
        </label>
        <input
          id="trackingId"
          type="text"
          value={trackingId}
          onChange={(e) => setTrackingId(e.target.value)}
          required
          autoComplete="off"
          placeholder="Enter the AWB number"
          className={inputClass}
        />
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-gray-700">Network</p>
        {choosingNetwork ? (
          <div className="flex gap-2">
            <select
              value={networkName}
              onChange={(e) => setNetworkName(e.target.value)}
              required
              aria-label="Network"
              className={`${inputClass} flex-1`}
            >
              <option value="">Select network</option>
              {options.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            {currentNetwork && (
              <button
                type="button"
                onClick={keepNetwork}
                className="shrink-0 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Keep {currentNetwork}
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-lg border border-gray-300 bg-gray-50 px-3 py-3">
            <span className="text-base font-semibold text-black">
              {currentNetwork}
            </span>
            <button
              type="button"
              onClick={startChange}
              className="text-sm font-semibold text-black underline underline-offset-2"
            >
              Change
            </button>
          </div>
        )}
        {changing && (
          <p className="mt-1.5 text-xs text-amber-700">
            Changing the network updates the job and is saved in the audit log.
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={recording || !isPaid}
        className="min-h-12 w-full rounded-lg bg-black px-4 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:self-start"
      >
        {recording ? "Recording..." : "Record shipment"}
      </button>
    </form>
  );
};

export default Shipment;
