import mongoose from "mongoose";

const InterviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    question: {
      type: String,
      required: true,
    },
    userAnswer: {
      type: String,
      default: "",
    },
    feedback: {
      type: String,
      default: "",
    },
    rating: {
      type: Number,
      default: 0, // e.g. Score/rating out of 10
    },
    notes: {
      type: String,
      default: "", // Editable user comments/notes
    },
  },
  {
    timestamps: true,
  }
);

const Interview = mongoose.model("Interview", InterviewSchema);
export default Interview;
