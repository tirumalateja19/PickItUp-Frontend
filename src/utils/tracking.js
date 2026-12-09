// Direct tracking links for the carriers we dispatch with. Any other network (DPD, ...)
// has no link: the message then just gives the tracking ID.
const CARRIER_LINKS = {
  dhl: (id) =>
    `https://www.dhl.com/global-en/home/tracking/tracking-express.html?submit=1&tracking-id=${id}`,
  ups: (id) => `https://www.ups.com/track?loc=en_US&tracknum=${id}`,
  fedex: (id) => `https://www.fedex.com/fedextrack/?trknbr=${id}`,
};

const carrierKey = (networkName = "") =>
  String(networkName).toLowerCase().replace(/[^a-z]/g, "");

export const trackingUrl = (networkName, trackingId) => {
  const id = String(trackingId || "").trim();
  const link = CARRIER_LINKS[carrierKey(networkName)];
  return link && id ? link(encodeURIComponent(id)) : null;
};

// The message the customer gets on WhatsApp once the parcel is dispatched.
export const buildTrackingMessage = ({ clientName, networkName, trackingId }) => {
  const url = trackingUrl(networkName, trackingId);
  return [
    "📦 *Your parcel has been dispatched*",
    "-----------------------------",
    clientName ? `👤 *${clientName}*` : null,
    networkName ? `🚚 *Network:* ${networkName}` : null,
    `🔢 *Tracking ID:* ${trackingId}`,
    url ? `🔗 *Track here:* ${url}` : null,
  ]
    .filter(Boolean)
    .join("\n");
};
