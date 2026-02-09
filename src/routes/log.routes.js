const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");

const Session = require("../models/Session");
const EventLog = require("../models/EventLog");

const router = express.Router();

/**
 * START DRIVING SESSION
 * OPTION B:
 * - If session already active → return existing sessionId
 * - Do NOT throw error
 */
router.post("/session/start", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "driver") {
      return res.status(403).json({ message: "Access denied" });
    }

    // Check for existing active session
    const activeSession = await Session.findOne({
      employeeId: req.user.employeeId,
      isActive: true,
    });

    if (activeSession) {
      // OPTION B: return existing session
      return res.json({
        sessionId: activeSession._id,
        message: "Session already active",
      });
    }

    // Create new session
    const session = await Session.create({
      employeeId: req.user.employeeId,
      isActive: true,
    });

    return res.json({
      sessionId: session._id,
      message: "New session started",
    });
  } catch (err) {
    console.error("Session start error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * LOG EVENT
 */
router.post("/event", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "driver") {
      return res.status(403).json({ message: "Access denied" });
    }

    const { sessionId, eventType } = req.body;

    if (!sessionId || !eventType) {
      return res.status(400).json({ message: "Missing fields" });
    }

    await EventLog.create({
      sessionId,
      employeeId: req.user.employeeId,
      eventType,
    });

    return res.json({ message: "Event logged" });
  } catch (err) {
    console.error("Event log error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * STOP DRIVING SESSION
 */
router.post("/session/stop", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "driver") {
      return res.status(403).json({ message: "Access denied" });
    }

    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ message: "Session ID required" });
    }

    await Session.findByIdAndUpdate(sessionId, {
      isActive: false,
      endTime: new Date(),
    });

    return res.json({ message: "Session stopped" });
  } catch (err) {
    console.error("Session stop error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
