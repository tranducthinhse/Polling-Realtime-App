import mongoose from "mongoose";

const pollSchema = new mongoose.Schema({
  question: String,
  options: [
    {
      text: String,
      votes: { type: Number, default: 0 },
    },
  ],
  likes: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model("Poll", pollSchema);
