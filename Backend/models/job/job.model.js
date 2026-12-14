import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    location: {
      type: String,
      required: true
    },

    employmentType: {
      type: String,
      enum: [
        "full-time",
        "part-time",
        "internship",
        "contract"
      ],
      required: true
    },

    department: {
      type: String,
      trim: true,
      default: "Software & Web Development",
      index: true
    },

    salary: {
      min: Number,
      max: Number,
      currency: {
        type: String,
        default: "INR"
      }
    },

    experience: {
      min: Number,
      max: Number
    },

    skills: [{
      type: String,
      trim: true
    }],

    openings: {
      type: Number,
      default: 1,
      min: 1
    },

    status: {
      type: String,
      enum: ["draft", "active", "closed", "restricted"],
      default: "draft"
    },

    applicationDeadline: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Useful indexes
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ company: 1, status: 1 });
jobSchema.index({ company: 1, createdAt: -1 });
jobSchema.index({ status: 1, department: 1, createdAt: -1 });
jobSchema.index({ status: 1, employmentType: 1, createdAt: -1 });
jobSchema.index({ createdAt: -1 });

const Job = mongoose.model("Job", jobSchema);

export default Job;