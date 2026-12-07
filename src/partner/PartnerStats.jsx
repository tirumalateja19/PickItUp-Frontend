import StatsView from "../jobs/StatsView";

const PartnerStats = () => (
  <StatsView endpoint="/api/partner/jobs/stats" allowAll={false} />
);

export default PartnerStats;
