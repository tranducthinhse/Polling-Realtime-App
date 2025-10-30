import express from "express";
import mongoose from "mongoose";
import Poll from "../models/Poll.js";
import { getIO } from "../socket.js";

const router = express.Router();

// 🟢 Lấy tất cả polls
router.get("/", async (req, res) => {
  try {
    const polls = await Poll.find();
    res.json(polls);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🟢 Tạo poll mới
router.post("/", async (req, res) => {
  try {
    const poll = await Poll.create(req.body);
    try {
      getIO().emit("pollCreated", poll);
    } catch (socketError) {
      console.error("Socket emit error:", socketError);
    }
    res.json(poll);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🟢 Bỏ phiếu (vote)
router.post("/:id/vote", async (req, res) => {
  try {
    console.log("Vote request received:", { pollId: req.params.id, body: req.body });
    
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid poll ID format" });
    }

    const poll = await Poll.findById(req.params.id);
    if (!poll) {
      console.log("Poll not found:", req.params.id);
      return res.status(404).json({ error: "Poll not found" });
    }

    const { optionIndex } = req.body;
    if (optionIndex === undefined || !poll.options[optionIndex]) {
      console.log("Invalid option index:", { optionIndex, availableOptions: poll.options.length });
      return res.status(400).json({ error: "Invalid option index" });
    }

    poll.options[optionIndex].votes++;
    
    try {
      await poll.save();
      console.log("Vote recorded successfully:", { 
        pollId: poll._id, 
        optionIndex, 
        newVoteCount: poll.options[optionIndex].votes 
      });
    } catch (saveError) {
      console.error("Error saving poll:", saveError);
      return res.status(500).json({ error: "Failed to save vote" });
    }

    try {
      getIO().emit("pollUpdated", poll);
      console.log("Socket event emitted for poll update");
    } catch (socketError) {
      console.error("Socket emit error:", socketError);
      // Continue with the response even if socket emit fails
    }

    res.json(poll);
  } catch (err) {
    console.error("Vote handling error:", err);
    res.status(500).json({ error: err.message });
  }
});

// 🟢 Like poll
router.post("/:id/like", async (req, res) => {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) {
      return res.status(404).json({ error: "Poll not found" });
    }
    poll.likes++;
    await poll.save();
    try {
      getIO().emit("pollUpdated", poll);
    } catch (socketError) {
      console.error("Socket emit error:", socketError);
    }
    res.json(poll);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
