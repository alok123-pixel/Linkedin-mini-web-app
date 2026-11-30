import { useEffect, useRef, useState } from "react";
import { Check, Palette } from "lucide-react";

const COLORS = [
  { name: "Blue", value: "#3B82F6" },
  { name: "Indigo", value: "#6366F1" },
  { name: "Purple", value: "#8B5CF6" },
  { name: "Green", value: "#10B981" },
  { name: "Red", value: "#EF4444" },
  { name: "Orange", value: "#F97316" },
  { name: "Teal", value: "#14B8A6" },
  { name: "Pink", value: "#EC4899" },
  { name: "Gray", value: "#6B7280" },
  { name: "Black", value: "#1F2937" },
];

const ColorPicker = ({ selectedColor, onChange }) => {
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
        className="flex items-center gap-1.5 rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 px-3 py-2 text-sm font-medium text-purple-600 ring-purple-300 transition-all hover:ring"
      >
        <Palette size={14} />
        <span className="max-sm:hidden">Accent</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full z-30 mt-2 grid w-64 grid-cols-4 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-xl">
          {COLORS.map((color) => {
            const isSelected =
              selectedColor?.toLowerCase() === color.value.toLowerCase();

            return (
              <button
                key={color.value}
                type="button"
                onClick={() => {
                  onChange(color.value);
                  setIsOpen(false);
                }}
                className="group flex flex-col items-center gap-1"
              >
                <div
                  className="flex size-10 items-center justify-center rounded-full border border-black/10 transition-transform group-hover:scale-105"
                  style={{ backgroundColor: color.value }}
                >
                  {isSelected && <Check className="size-4 text-white" />}
                </div>
                <span className="text-xs text-gray-600">{color.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ColorPicker;
