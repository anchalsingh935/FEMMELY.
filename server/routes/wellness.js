
const express = require("express");
const router = express.Router();

const WellnessEntry = require("../models/WellnessEntry");
const { protect } = require("../middleware/auth");

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

// --------------------------------------------------
// DATE VALIDATION
// --------------------------------------------------

const isValidDate = (date) => {
  if (typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

// Get start date of a 7-calendar-day period
const getSevenDayStart = (date) => {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  parsed.setUTCDate(parsed.getUTCDate() - 6);

  return parsed.toISOString().slice(0, 10);
};

// --------------------------------------------------
// SAVE OR UPDATE DAILY WELLNESS CHECK-IN
// --------------------------------------------------

router.post("/", protect, async (req, res) => {
  try {
    const {
      date,
      waterMl,
      sleepHours,
      activityMinutes,
      mood,
      notes
    } = req.body;

    if (
      !isValidDate(date) ||
      !Number.isFinite(waterMl) ||
      !Number.isFinite(sleepHours) ||
      !Number.isFinite(activityMinutes) ||
      waterMl < 0 ||
      sleepHours < 0 ||
      sleepHours > 24 ||
      activityMinutes < 0 ||
      !mood
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid wellness details."
      });
    }

    const entry = await WellnessEntry.findOneAndUpdate(
      {
        user: req.user._id,
        date
      },
      {
        $set: {
          waterMl,
          sleepHours,
          activityMinutes,
          mood,
          notes: notes || ""
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    res.json({
      success: true,
      message: "Wellness check-in saved successfully.",
      entry
    });

  } catch (error) {
    console.error("Wellness save error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to save wellness check-in."
    });
  }
});

// --------------------------------------------------
// GET WELLNESS HISTORY
// --------------------------------------------------

router.get("/", protect, async (req, res) => {
  try {
    const entries = await WellnessEntry.find({
      user: req.user._id
    }).sort({ date: -1 });

    res.json({
      success: true,
      entries
    });

  } catch (error) {
    console.error("Wellness history error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch wellness history."
    });
  }
});

// --------------------------------------------------
// GET ONE DAY'S WELLNESS ENTRY
// --------------------------------------------------

router.get("/:date", protect, async (req, res) => {
  try {
    const date = req.params.date;

    if (!isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date."
      });
    }

    const entry = await WellnessEntry.findOne({
      user: req.user._id,
      date
    });

    res.json({
      success: true,
      entry
    });

  } catch (error) {
    console.error("Wellness entry error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch wellness entry."
    });
  }
});

// --------------------------------------------------
// AI WELLNESS COACH + 7-DAY HISTORY
// --------------------------------------------------

router.post("/:date/coach", protect, async (req, res) => {
  try {
    const {
      message,
      selectedOptions = []
    } = req.body;

    const requestedDate = req.params.date;

    if (!isValidDate(requestedDate)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date."
      });
    }

    if (
      (message !== undefined &&
        (typeof message !== "string" || message.length > 2000)) ||
      !Array.isArray(selectedOptions) ||
      selectedOptions.length > 8 ||
      !selectedOptions.every(
        (option) =>
          typeof option === "string" &&
          option.trim().length > 0 &&
          option.length <= 200
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid answer."
      });
    }

    const cleanMessage = (message || "").trim();

// Text must never be empty because MongoDB requires it
const userDisplayText =
  cleanMessage || selectedOptions.join(", ");

    if (!cleanMessage && selectedOptions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter or select an answer."
      });
    }

    // Find current user's daily entry
    const entry = await WellnessEntry.findOne({
      user: req.user._id,
      date: requestedDate
    });

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Please save your daily check-in first."
      });
    }

    // Fetch actual 7-calendar-day history
    const startDate = getSevenDayStart(requestedDate);

    const recentEntries = await WellnessEntry.find({
      user: req.user._id,
      date: {
        $gte: startDate,
        $lte: requestedDate
      }
    })
      .sort({ date: 1 })
      .select(
        "date waterMl sleepHours activityMinutes mood notes"
      )
      .lean();

    // Prepare chronological history for AI
    const wellnessHistory = recentEntries.map((record) => ({
      date: record.date,
      waterMl: record.waterMl,
      sleepHours: record.sleepHours,
      activityMinutes: record.activityMinutes,
      mood: record.mood,
      notes: record.notes || ""
    }));

    // Get previous AI question
    const lastAssistantMessage = [...entry.conversation]
      .reverse()
      .find((item) => item.role === "assistant");

    const previousQuestion =
  lastAssistantMessage?.interaction?.question || "";

    // Prepare user's answer
    const selectedAnswer = selectedOptions.length
      ? `Selected options: ${selectedOptions.join(", ")}`
      : "";

    const aiMessage = [
      cleanMessage,
      selectedAnswer
    ].filter(Boolean).join("\n");

    

// Prepare previous conversation as historical context
const history = entry.conversation
  .filter((item) => {
    if (item.role !== "user") return true;

    const text = (item.text || "").trim().toLowerCase();

    return (
      !text.startsWith(
        "i have just saved or updated my daily wellness check-in"
      ) &&
      !text.startsWith(
        "please review my daily wellness check-in and start a conversation"
      )
    );
  })
  .map((item) => {
  if (item.role === "assistant") {
    const interaction = item.interaction || {};

    const historyParts = [
      item.text || interaction.message || ""
    ];

    if (interaction.question) {
      historyParts.push(
        `Follow-up question asked: ${interaction.question}`
      );
    }

    if (
      Array.isArray(interaction.options) &&
      interaction.options.length > 0
    ) {
      historyParts.push(
        `Available options: ${interaction.options.join(", ")}`
      );
    }

    return {
      role: "assistant",
      text:
        "[HISTORICAL CONTEXT - NOT CURRENT HEALTH STATUS]\n" +
        historyParts.join("\n")
    };
  }

  return {
    role: "user",
    text:
      "[PREVIOUS USER MESSAGE - CURRENT STATUS UNKNOWN]\n" +
      (item.text || "")
  };
});

    // Call AI service
    const aiResponse = await fetch(
      `${AI_SERVICE_URL}/api/wellness/coach`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
  message: aiMessage,
  previousQuestion,
  waterMl: entry.waterMl,
  sleepHours: entry.sleepHours,
  activityMinutes: entry.activityMinutes,
  mood: entry.mood,
  notes: entry.notes,
  history,
  wellnessHistory
})
      }
    );

    const result = await aiResponse.json();

    if (!aiResponse.ok || !result.success) {
      throw new Error(
        result.detail ||
        result.message ||
        "AI Wellness Coach request failed."
      );
    }

    // Complete answer for follow-up history
const userAnswerForHistory = [
  cleanMessage,
  ...selectedOptions
].filter(Boolean).join("\n");

   // Save user response only if it is a genuine user message
const isAutoCheckInMessage =
  cleanMessage.trim().toLowerCase().startsWith(
    "i have just saved or updated my daily wellness check-in"
  ) ||
  cleanMessage.trim().toLowerCase().startsWith(
    "please review my daily wellness check-in and start a conversation"
  );

if (!isAutoCheckInMessage) {
  entry.conversation.push({
    role: "user",
    text: userDisplayText,
    ...(selectedOptions.length
      ? { selectedOptions }
      : {})
  });
}

    // Save AI response
    entry.conversation.push({
      role: "assistant",
      text: result.reply,
      ...(result.interaction
        ? { interaction: result.interaction }
        : {})
    });

    // Save follow-up answer
    if (previousQuestion) {
      entry.followUpAnswers.push({
        question: previousQuestion,
        answer: userAnswerForHistory,
        category: "wellness"
      });
    }

    await entry.save();

    res.json({
      success: true,
      reply: result.reply,
      interaction: result.interaction || null,
      conversation: entry.conversation,
      emergency: result.emergency || false,
      sources: result.sources || []
    });

  } catch (error) {
    console.error("Wellness Coach error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to generate wellness guidance right now."
    });
  }
});

module.exports = router;
