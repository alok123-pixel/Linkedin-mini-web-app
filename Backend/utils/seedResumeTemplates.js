import ResumeTemplate from "../models/resume/resumeTemplate.model.js";

const DEFAULT_TEMPLATES = [
  {
    slug: "classic",
    name: "Classic",
    description:
      "A clean, traditional resume format with clear sections and professional typography.",
    layoutType: "classic",
    defaultAccentColor: "#3B82F6",
    isActive: true,
  },
  {
    slug: "modern",
    name: "Modern",
    description:
      "Sleek design with a single use of color and modern font choices.",
    layoutType: "modern",
    defaultAccentColor: "#2563EB",
    isActive: true,
  },
  {
    slug: "minimal-image",
    name: "Minimal Image",
    description:
      "Minimal design with a profile image and clean two-column typography.",
    layoutType: "minimal-image",
    defaultAccentColor: "#4F46E5",
    isActive: true,
  },
  {
    slug: "minimal",
    name: "Minimal",
    description:
      "Ultra-clean design that puts your content front and center.",
    layoutType: "minimal",
    defaultAccentColor: "#10B981",
    isActive: true,
  },
];

/**
 * Seeds default resume templates only when the collection is empty so admin edits persist.
 */
export async function seedResumeTemplates() {
  try {
    const count = await ResumeTemplate.countDocuments();
    if (count > 0) return;

    await ResumeTemplate.insertMany(DEFAULT_TEMPLATES);
    console.log("Seeded default resume templates.");
  } catch (error) {
    console.error("Failed to seed resume templates:", error.message);
  }
}
