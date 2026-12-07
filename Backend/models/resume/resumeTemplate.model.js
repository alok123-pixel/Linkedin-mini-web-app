import mongoose from "mongoose";

const resumeTemplateSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    layoutType: {
      type: String,
      enum: ["classic", "modern", "minimal-image", "minimal"],
      required: true,
      default: "classic",
    },
    defaultAccentColor: {
      type: String,
      trim: true,
      default: "#3B82F6",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const ResumeTemplate = mongoose.model("ResumeTemplate", resumeTemplateSchema);
export default ResumeTemplate;
