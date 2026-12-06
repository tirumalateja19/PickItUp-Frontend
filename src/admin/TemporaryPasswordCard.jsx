import { useState } from "react";
import toast from "react-hot-toast";
import { Check, Copy, MessageCircle } from "lucide-react";
import {
  buildCredentialsMessage,
  openWhatsAppText,
} from "../utils/whatsapp";

// Shows a temporary password exactly once (the server never stores it in plain text).
// The admin copies it or sends it to the partner on WhatsApp.
const TemporaryPasswordCard = ({ userName, contactNumber, temporaryPassword }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the password and copy it by hand.");
    }
  };

  const handleWhatsApp = () => {
    const opened = openWhatsAppText(
      contactNumber,
      buildCredentialsMessage({ userName, temporaryPassword }),
    );
    if (!opened) toast.error("This partner has no valid contact number");
  };

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm text-amber-900">
        Temporary password for{" "}
        <span className="font-semibold capitalize">{userName}</span>
      </p>

      <p className="mt-2 select-all break-all rounded-lg border border-amber-200 bg-white px-3 py-3 text-center font-mono text-2xl tracking-wider text-black">
        {temporaryPassword}
      </p>

      <p className="mt-2 text-xs text-amber-800">
        This is shown only once. The partner must choose a new password when
        they log in.
      </p>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleCopy}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white py-2.5 text-sm font-semibold text-black transition hover:bg-gray-50"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Copied" : "Copy"}
        </button>
        <button
          type="button"
          onClick={handleWhatsApp}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700"
        >
          <MessageCircle size={16} />
          Send on WhatsApp
        </button>
      </div>
    </div>
  );
};

export default TemporaryPasswordCard;
