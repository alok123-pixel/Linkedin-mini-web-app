import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Download } from "lucide-react";

import api from "../../services/api";
import Loader from "../../components/resume/Loader";
import ResumePreview from "../../components/resume/ResumePreview";

function PublicResume() {
  const { id } = useParams();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadResume = async () => {
      try {
        const response = await api.get(`/resumes/public/${id}`);
        if (!ignore) {
          setResume(response.data.resume);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Resume could not be found."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadResume();
    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) {
    return <Loader />;
  }

  if (error || !resume) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f5f8] px-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <p className="text-base font-semibold text-gray-800">
            {error || "Resume not found"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 px-4 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-5xl">
        <div className="mb-4 flex items-center justify-between print:hidden">
          <h1 className="text-lg font-bold text-gray-800">{resume.title}</h1>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 px-5 py-2 text-xs font-medium text-blue-700 ring-blue-300 transition hover:ring"
          >
            <Download className="size-4" />
            Download / Print
          </button>
        </div>

        <ResumePreview
          data={resume}
          template={resume.template}
          templateLayout={resume.templateLayout}
          accentColor={resume.accentColor}
        />
      </div>
    </div>
  );
}

export default PublicResume;
