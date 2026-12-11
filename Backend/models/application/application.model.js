import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true
    },

    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Resume"
    },

    resumeUrl: {
      type: String,
      trim: true,
      default: ""
    },

    resumeFileName: {
      type: String,
      trim: true,
      default: ""
    },

    coverLetter: {
      type: String,
      trim: true,
      maxlength: 3000
    },

    status: {
      type: String,
      enum: [
        "pending",
        "reviewed",
        "shortlisted",
        "rejected",
        "accepted"
      ],
      default: "pending"
    },

    appliedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate applications
applicationSchema.index(
  { candidate: 1, job: 1 },
  { unique: true }
);

// Useful for company application dashboard
applicationSchema.index({ job: 1, status: 1 });

const Application = mongoose.model(
  "Application",
  applicationSchema
);

export default Application;
