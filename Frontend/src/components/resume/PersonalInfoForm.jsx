import {
  BriefcaseBusiness,
  Globe,
  Mail,
  MapPin,
  Phone,
  Upload,
  User,
} from "lucide-react";
import LinkedinIcon from "./LinkedinIcon";

const FIELDS = [
  {
    key: "full_name",
    label: "Full Name",
    icon: User,
    type: "text",
    placeholder: "Enter your full name",
    required: true,
  },
  {
    key: "email",
    label: "Email Address",
    icon: Mail,
    type: "email",
    placeholder: "Enter your email address",
    required: true,
  },
  {
    key: "phone",
    label: "Phone Number",
    icon: Phone,
    type: "tel",
    placeholder: "Enter your phone number",
    required: true,
  },
  {
    key: "location",
    label: "Location",
    icon: MapPin,
    type: "text",
    placeholder: "Enter your location",
  },
  {
    key: "profession",
    label: "Profession",
    icon: BriefcaseBusiness,
    type: "text",
    placeholder: "Enter your profession",
  },
  {
    key: "linkedin",
    label: "LinkedIn Profile",
    icon: LinkedinIcon,
    type: "text",
    placeholder: "Enter your LinkedIn URL",
  },
  {
    key: "website",
    label: "Personal Website",
    icon: Globe,
    type: "text",
    placeholder: "Enter your personal website",
  },
];

const PersonalInfoForm = ({ data = {}, onChange }) => {
  const handleChange = (field, value) => {
    onChange({ ...data, [field]: value });
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;

      const img = new Image();
      img.onload = () => {
        const maxSide = 400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          handleChange("image", canvas.toDataURL("image/jpeg", 0.85));
        } else {
          handleChange("image", reader.result);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">
          Personal Information
        </h3>
        <p className="text-sm text-gray-500">
          Get started with the personal information
        </p>
      </div>

      {/* Upload / Change user image */}
      <div className="flex items-center gap-4">
        {data.image ? (
          <img
            src={
              typeof data.image === "string"
                ? data.image
                : URL.createObjectURL(data.image)
            }
            alt="Profile"
            className="size-14 shrink-0 rounded-full border border-indigo-200 object-cover"
          />
        ) : (
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full border border-gray-300 bg-gray-50 text-gray-500">
            <User className="size-6" />
          </div>
        )}

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700">
          <Upload className="size-3.5" />
          <span>{data.image ? "Change user image" : "Upload user image"}</span>

          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </label>
      </div>

      {/* Input fields */}
      <div className="space-y-4">
        {FIELDS.map((field) => {
          const Icon = field.icon;
          return (
            <div key={field.key} className="space-y-1.5">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <Icon className="size-4 text-gray-500" />
                <span>{field.label}</span>
                {field.required && <span className="text-red-500">*</span>}
              </label>

              <input
                type={field.type}
                value={data[field.key] || ""}
                onChange={(e) => handleChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                required={field.required}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm text-gray-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PersonalInfoForm;
