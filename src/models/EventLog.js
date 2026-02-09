const mongoose = require("mongoose");

const eventLogSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Session",
      required: true,
    },
    employeeId: {
      type: String,
      required: true,
    },
    eventType: {
      type: String,
      enum: ["YAWN", "DROWSY_START", "DROWSY_END", "ALARM"],
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EventLog", eventLogSchema);
