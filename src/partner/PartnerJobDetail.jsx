import { useEffect, useState } from "react";
import { useParams, Link } from "react-router";
import api from "../api/axios";
import JobDetailsForm from "../jobs/JobDetailsForm";
import PhotoUpload from "../jobs/PhotoUpload";
import SubmitSection from "../jobs/SubmitSection";
import JobTimeline from "../jobs/JobTimeline";
import JobSummary from "../jobs/JobSummary";
import { ArrowLeft, Loader2, MapPin, Phone } from "lucide-react";
import SectionCard from "../jobs/SectionCard";
import QuestionsPanel from "../jobs/QuestionsPanel";
import JobSectionNav from "../jobs/JobSectionNav";
import StatusBadge from "../jobs/StatusBadge";

const sectionClass = "border-t border-gray-200 pt-5";
const PartnerJobDetail = () => {
  const { id } = useParams();
  const [jobData, setJobData] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/api/partner/jobs/${id}`);
        setJobData(response.data.jobData);
        setItems(response.data.items);
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to load job");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 size={32} className="animate-spin text-black" />
      </div>
    );
  }
  if (error) return <div className="p-2 text-red-600">{error}</div>;
  if (!jobData) return <div className="p-2">Job not found</div>;

  const { clientName, clientNumber, clientAddress, clientCity } = jobData;

  return (
    <div className="p-2 max-sm:p-0">
      <Link
        to="/partner/jobs"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-black transition mb-4"
      >
        <ArrowLeft className="size-4" />
        Back to Jobs
      </Link>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 max-sm:gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col gap-5 max-sm:gap-4 max-sm:rounded-none max-sm:border-0 max-sm:bg-transparent max-sm:p-0">
          <div className="max-sm:rounded-2xl max-sm:border max-sm:border-gray-200 max-sm:bg-white max-sm:p-4">
            <div className="mb-1 flex min-w-0 flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold text-black">{clientName}</h2>
              <span className="sm:hidden">
                <StatusBadge status={jobData.status} />
              </span>
            </div>
            <p className="text-sm text-gray-600">
              {clientAddress}, {clientCity}
            </p>
            <a
              href={`tel:${clientNumber}`}
              className="block text-sm text-gray-600"
            >
              {clientNumber}
            </a>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
              <a
                href={`tel:${clientNumber}`}
                className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-800 ${
                  jobData.mapLink ? "" : "col-span-2"
                }`}
              >
                <Phone size={16} />
                Call
              </a>
              {jobData.mapLink && (
                <a
                  href={jobData.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-800"
                >
                  <MapPin size={16} />
                  Map
                </a>
              )}
            </div>

            {jobData.mapLink && (
              <a
                href={jobData.mapLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 max-sm:hidden inline-flex items-center gap-1.5 text-sm px-4 py-1.5 rounded-full border border-gray-300 hover:bg-gray-50 transition"
              >
                <MapPin className="size-3.5" />
                Open map
              </a>
            )}
          </div>

          <JobSectionNav
            items={[
              { id: "sec-questions", label: "Questions" },
              { id: "sec-receiver", label: "Receiver" },
              { id: "sec-package", label: "Package" },
              { id: "sec-payment", label: "Payment" },
              { id: "sec-photos", label: "Photos" },
              { id: "sec-submit", label: "Submit" },
            ]}
          />

          <SectionCard
            id="sec-questions"
            title="Questions"
            subtitle="Ask the admin if something is unclear"
          >
            <QuestionsPanel jobId={id} />
          </SectionCard>

          <div className={`${sectionClass} max-sm:border-0 max-sm:pt-0`}>
            <JobDetailsForm
              jobData={jobData}
              jobId={id}
              setJobData={setJobData}
              items={items}
              setItems={setItems}
            />
          </div>

          <SectionCard
            id="sec-photos"
            step={4}
            title="Photos"
            subtitle="ID proof, waybill, packed box and more"
          >
            <PhotoUpload
              jobId={id}
              locked={jobData.locked}
              purgedAt={jobData.photosPurgedAt}
            />
          </SectionCard>

          <SectionCard
            id="sec-submit"
            step={5}
            title="Submit"
            subtitle="Send to office and generate the POD slip"
          >
            <SubmitSection
              jobData={jobData}
              jobId={id}
              setJobData={setJobData}
            />
          </SectionCard>
        </div>

        <div className="flex flex-col gap-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <p className="text-xs text-gray-500 mb-4">Progress</p>
            <JobTimeline status={jobData.status} />
          </div>
          <JobSummary jobData={jobData} />
        </div>
      </div>
    </div>
  );
};

export default PartnerJobDetail;
