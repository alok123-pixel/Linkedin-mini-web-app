import { useState } from "react";
import toast from "react-hot-toast";
import { Loader2, Sparkles } from "lucide-react";
import api from "../../services/api";

const ProfessionalSummaryForm = ({ data, onChange, setResumeData }) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const generateSummary = async () => {
    try {
      setIsGenerating(true);
      const prompt = `enhance my professional summary "${data || ""}"`;
      const response = await api.post(
        "/ai/enhance-pro-sum",
        {
          userContent: prompt,
        },
        { timeout: 25000 }
      );

      if (response.data?.enhancedContent) {
        setResumeData((prev) => ({
          ...prev,
          professional_summary: response.data.enhancedContent,
        }));
        toast.success("Summary enhanced with AI");
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "AI enhancement service is not available yet."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
            Professional Summary
          </h3>
          <p className="text-sm text-gray-500">
            Add summary for your resume here
          </p>
        </div>

        <button
          type="button"
          disabled={isGenerating}
          onClick={generateSummary}
          className="flex items-center gap-2 rounded bg-purple-100 px-3 py-1.5 text-sm font-medium text-purple-700 transition-colors hover:bg-purple-200 disabled:opacity-50"
        >
          {isGenerating ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Sparkles className="size-4" />
          )}
          {isGenerating ? "Enhancing..." : "AI Enhance"}
        </button>
      </div>

      <div className="mt-4">
        <textarea
          value={data || ""}
          rows={7}
          onChange={(e) => onChange(e.target.value)}
          className="mt-2 w-full resize-none rounded-lg border border-gray-300 p-3 px-4 text-sm outline-none transition-colors focus:border-indigo-500 focus:ring focus:ring-indigo-500/20"
          placeholder="Write a compelling professional summary that highlights your key strengths and career objectives..."
        />

        <p className="mx-auto mt-2 max-w-[85%] text-center text-xs text-gray-500">
          Tip: Keep it concise (3-4 sentences) and focus on your most relevant
          achievements and skills.
        </p>
      </div>
    </div>
  );
};

export default ProfessionalSummaryForm;
