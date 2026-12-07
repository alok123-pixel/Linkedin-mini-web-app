import { useState } from "react";
import { LayoutTemplate, X } from "lucide-react";

const LAYOUT_OPTIONS = [
  { value: "classic", label: "Classic (Traditional Header + Sections)" },
  { value: "modern", label: "Modern (Colored Header + Two-Column)" },
  { value: "minimal-image", label: "Minimal Image (Profile Photo + Sidebar)" },
  { value: "minimal", label: "Minimal (Clean Typography-First)" },
];

const ACCENT_COLORS = [
  "#3B82F6",
  "#2563EB",
  "#4F46E5",
  "#10B981",
  "#8B5CF6",
  "#0F172A",
  "#EA580C",
  "#DB2777",
];

function TemplateFormModal({ template, saving, onClose, onSubmit }) {
  const [name, setName] = useState(template?.name || "");
  const [layoutType, setLayoutType] = useState(
    template?.layoutType || "classic"
  );
  const [defaultAccentColor, setDefaultAccentColor] = useState(
    template?.defaultAccentColor || "#3B82F6"
  );
  const [description, setDescription] = useState(template?.description || "");
  const [isActive, setIsActive] = useState(
    template?.isActive !== undefined ? template.isActive : true
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;

    onSubmit({
      name: name.trim(),
      layoutType,
      defaultAccentColor,
      description: description.trim(),
      isActive,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <LayoutTemplate size={18} />
            </div>
            <h3 className="text-base font-bold text-gray-900">
              {template ? "Edit Resume Template" : "Add Resume Template"}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Template Name *
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Executive Pro"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Base Layout Style
            </label>
            <select
              value={layoutType}
              onChange={(event) => setLayoutType(event.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            >
              {LAYOUT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Default Accent Color
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setDefaultAccentColor(hex)}
                  aria-label={`Select ${hex}`}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    defaultAccentColor === hex
                      ? "scale-110 border-gray-900"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                value={defaultAccentColor}
                onChange={(event) => setDefaultAccentColor(event.target.value)}
                className="h-7 w-9 cursor-pointer rounded border border-gray-200 bg-white p-0.5"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700">
              Description
            </label>
            <textarea
              rows={3}
              maxLength={300}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Briefly describe who this template is best for..."
              className="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-gray-50 px-3.5 py-2.5 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="font-medium">
              Available to candidates immediately
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : template
                  ? "Update Template"
                  : "Create Template"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TemplateFormModal;
