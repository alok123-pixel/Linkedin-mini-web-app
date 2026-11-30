import { useEffect, useRef, useState } from "react";
import { Check, Layout } from "lucide-react";
import { RESUME_TEMPLATES } from "./templates/templateRegistry";

const TemplateSelector = ({ selectedTemplate, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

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
          {RESUME_TEMPLATES.map((template) => {
            const isSelected = selectedTemplate === template.id;
            return (
              <div
                key={template.id}
                onClick={() => {
                  onChange(template.id);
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
                  <h4 className="text-sm font-semibold text-gray-800">
                    {template.name}
                  </h4>
                  <div className="mt-1.5 rounded bg-blue-50 p-2 text-xs italic text-gray-500">
                    {template.preview}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TemplateSelector;
