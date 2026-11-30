import ClassicTemplate from "./ClassicTemplate";
import MinimalTemplate from "./MinimalTemplate";
import MinimalImageTemplate from "./MinimalImageTemplate";
import ModernTemplate from "./ModernTemplate";

export const RESUME_TEMPLATES = [
  {
    id: "classic",
    name: "Classic",
    preview:
      "A clean, traditional resume format with clear sections and professional typography",
    component: ClassicTemplate,
  },
  {
    id: "modern",
    name: "Modern",
    preview:
      "Sleek design with a single use of color and modern font choices",
    component: ModernTemplate,
  },
  {
    id: "minimal-image",
    name: "Minimal Image",
    preview:
      "Minimal design with a single image and clean typography",
    component: MinimalImageTemplate,
  },
  {
    id: "minimal",
    name: "Minimal",
    preview:
      "Ultra-clean design that puts your content front and center",
    component: MinimalTemplate,
  },
];

export const TEMPLATE_MAP = Object.fromEntries(
  RESUME_TEMPLATES.map((tpl) => [tpl.id, tpl.component])
);
