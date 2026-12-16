
const express = require("express");
const mongoose = require("mongoose");
const Conversation = require("../models/Conversation");
const { protect } = require("../middleware/auth");

const router = express.Router();

// Create a new conversation
router.post("/", protect, async (req, res) => {
  try {
    const conversation = await Conversation.create({
      user: req.user.id,
      title: "New Conversation",
      messages: [],
    });

    res.status(201).json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error("Create conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to create conversation",
    });
  }
});

// Get all conversations of logged-in user
router.get("/", protect, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      user: req.user.id,
    })
      .select("title createdAt updatedAt")
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      conversations,
    });
  } catch (error) {
    console.error("Fetch conversations error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch conversations",
    });
  }
});

// Get a single conversation
router.get("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    res.json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error("Get conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch conversation",
    });
  }
});

// Save a message
router.post("/:id/messages", protect, async (req, res) => {
  try {
    const { role, text, emergency = false, sources = [] } = req.body;
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    if (!["user", "assistant"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message role",
      });
    }

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message text is required",
      });
    }

    if (typeof emergency !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Invalid emergency value",
      });
    }

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    conversation.messages.push({
      role,
      text: text.trim(),
      emergency: role === "assistant" && emergency,
      sources: role === "assistant" && Array.isArray(sources)
        ? sources
        : [],
    });

    if (
      conversation.title === "New Conversation" &&
      role === "user"
    ) {
      conversation.title = text.trim().slice(0, 50);
    }

    await conversation.save();

    res.status(201).json({
      success: true,
      message: "Message saved successfully",
      conversation,
    });
  } catch (error) {
    console.error("Save message error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to save message",
    });
  }
});


// Send message to Femmely AI and save the conversation
router.post("/:id/chat", protect, async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const safeHistory = Array.isArray(history)
      ? history
          .filter(
            (item) =>
              ["user", "assistant"].includes(item.role) &&
              typeof item.text === "string"
          )
          .slice(-10)
          .map((item) => ({
            role: item.role,
            text: item.text,
          }))
      : [];

    const aiResponse = await fetch(
      `${process.env.AI_SERVICE_URL || "http://127.0.0.1:8000"}/api/chat`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: message.trim(),
          history: safeHistory,
        }),
      }
    );

    const aiData = await aiResponse.json();

    if (!aiResponse.ok || !aiData.success || !aiData.reply) {
      console.error("AI service error:", aiData);

      return res.status(502).json({
        success: false,
        message: "Femmely AI could not generate a response.",
      });
    }

    conversation.messages.push({
      role: "user",
      text: message.trim(),
    });

    conversation.messages.push({
      role: "assistant",
      text: aiData.reply,
      emergency: aiData.emergency === true,
      sources: Array.isArray(aiData.sources)
        ? aiData.sources
        : [],
    });

    if (conversation.title === "New Conversation") {
      conversation.title = message.trim().slice(0, 50);
    }

    await conversation.save();

    res.json({
      success: true,
      reply: aiData.reply,
      emergency: aiData.emergency === true,
      sources: aiData.sources || [],
      conversation,
    });
  } catch (error) {
    console.error("AI chat integration error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to process your message.",
    });
  }
});



// Delete a conversation
router.delete("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const conversation = await Conversation.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    res.json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    console.error("Delete conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to delete conversation",
    });
  }
});

module.exports = router;
