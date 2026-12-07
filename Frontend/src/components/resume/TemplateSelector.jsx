import { useEffect, useRef, useState } from "react";
import { Check, Layout, Loader2 } from "lucide-react";
import api from "../../services/api";

const TemplateSelector = ({ selectedTemplate, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef(null);

  useEffect(() => {
    let ignore = false;

    const loadTemplates = async () => {
      try {
        const response = await api.get("/resumes/templates");
        if (!ignore) {
          setTemplates(response.data?.templates || []);
        }
      } catch {
        if (!ignore) {
          setTemplates([]);
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadTemplates();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-1.5 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 px-3 py-2 text-sm font-medium text-blue-600 ring-blue-300 transition-all hover:ring"
      >
        <Layout size={14} />
        <span className="max-sm:hidden">Template</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-30 mt-2 max-h-[70vh] w-80 max-w-[calc(100vw-3rem)] space-y-2.5 overflow-y-auto rounded-xl border border-gray-200 bg-white p-3 shadow-xl">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-gray-500">
              <Loader2 size={15} className="animate-spin text-blue-600" />
              Loading admin templates...
            </div>
          ) : templates.length === 0 ? (
            <p className="py-6 text-center text-xs text-gray-500">
              No active resume templates are available from the admin right now.
            </p>
          ) : (
            templates.map((template) => {
              const isSelected = selectedTemplate === template.slug;
              return (
                <div
                  key={template._id || template.slug}
                  onClick={() => {
                    onChange(template);
                    setIsOpen(false);
                  }}
                  className={`relative cursor-pointer rounded-lg border p-3 transition-all ${
                    isSelected
                      ? "border-indigo-400 bg-indigo-50/70"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {isSelected && (
                    <div className="absolute right-2.5 top-2.5">
                      <div className="flex size-5 items-center justify-center rounded-full bg-blue-500">
                        <Check className="h-3 w-3 text-white" />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 pr-6">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            template.defaultAccentColor || "#3B82F6",
                        }}
                      />
                      <h4 className="text-sm font-semibold text-gray-800">
                        {template.name}
                      </h4>
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium capitalize text-gray-500">
                        {template.layoutType}
                      </span>
                    </div>

                    {template.description && (
                      <div className="mt-1.5 rounded bg-blue-50 p-2 text-xs italic text-gray-500">
                        {template.description}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default TemplateSelector;
