import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000
    },

    image: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: ["active", "restricted"],
      default: "active"
    }
  },
  {
    timestamps: true
  }
);

postSchema.index({ status: 1, createdAt: -1 });
postSchema.index({ author: 1, status: 1, createdAt: -1 });

const Post = mongoose.model("Post", postSchema);

export default Post;