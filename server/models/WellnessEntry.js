
const mongoose = require("mongoose");

// Structured AI interaction schema
const interactionSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      default: ""
    },
    question: {
      type: String,
      default: null
    },
    options: {
      type: [String],
      default: []
    },
    allowMultiple: {
      type: Boolean,
      default: false
    },
    inputType: {
      type: String,
      enum: ["options", "text", "none"],
      default: "none"
    },
    nextStep: {
      type: String,
      enum: ["continue", "complete", "urgent"],
      default: "continue"
    }
  },
  { _id: false }
);

// Conversation message schema
const conversationSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true
    },
    text: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },

    // AI question/options; optional for old messages
    interaction: {
      type: interactionSchema,
      default: undefined
    },

    // User's selected checkbox/radio options
    selectedOptions: {
      type: [String],
      default: undefined
    }
  },
  { _id: true }
);

const wellnessEntrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    date: {
      type: String,
      required: true
    },

    waterMl: {
      type: Number,
      min: 0,
      required: true
    },

    sleepHours: {
      type: Number,
      min: 0,
      max: 24,
      required: true
    },

    activityMinutes: {
      type: Number,
      min: 0,
      required: true
    },

    mood: {
      type: String,
      enum: [
        "Happy",
        "Good",
        "Neutral",
        "Low",
        "Stressed",
        "Anxious"
      ],
      required: true
    },

    notes: {
      type: String,
      maxlength: 1000,
      default: ""
    },

    followUpAnswers: [
      {
        question: String,
        answer: String,
        category: String
      }
    ],

    conversation: {
      type: [conversationSchema],
      default: []
    },

    suggestions: {
      type: [String],
      default: []
    }
  },
  { timestamps: true }
);

// One check-in per user per date
wellnessEntrySchema.index(
  { user: 1, date: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "WellnessEntry",
  wellnessEntrySchema
);
