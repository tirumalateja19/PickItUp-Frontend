import { useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";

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

  if (!jobData.podSlipGenerated) {
    return (
      <p className="text-sm text-gray-500">
        Generate the pod slip first, then record the shipment here.
      </p>
    );
  }

  if (jobData.status === "Dispatched") {
    return (
      <p className="text-sm text-gray-600">
        Job has been dispatched
        {currentNetwork ? ` via ${currentNetwork}` : ""}.
      </p>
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
