const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");

const Session = require("../models/Session");
const EventLog = require("../models/EventLog");
const User = require("../models/User");

const generateDriverAssessment = require("../services/aiAssessment.service");

const router = express.Router();

/**
 * ===============================
 * GET ALL DRIVERS
 * ===============================
 */
router.get("/drivers", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const drivers = await User.find(
      { role: "driver" },
      { passwordHash: 0 }
    );

    res.json(drivers);
  } catch (err) {
    console.error("Drivers fetch error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * ===============================
 * DRIVER ANALYTICS + RISK ENGINE V2
 * ===============================
 */
router.get("/driver/:employeeId", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    const { employeeId } = req.params;

    const driver = await User.findOne(
      { employeeId, role: "driver" },
      { passwordHash: 0 }
    );

    if (!driver) {
      return res.status(404).json({ message: "Driver not found" });
    }

    const sessions = await Session.find({ employeeId }).sort({
      startTime: -1,
    });

    const sessionIds = sessions.map((s) => s._id);

    const events = await EventLog.find({
      sessionId: { $in: sessionIds },
    }).sort({ createdAt: 1 });

    const totalSessions = sessions.length;
    const totalYawns = events.filter(e => e.eventType === "YAWN").length;
    const totalAlarms = events.filter(e => e.eventType === "ALARM").length;

    let totalDrowsySeconds = 0;
    let drowsyStart = null;

    for (let event of events) {
      if (event.eventType === "DROWSY_START") {
        drowsyStart = new Date(event.createdAt);
      }
      if (event.eventType === "DROWSY_END" && drowsyStart) {
        const end = new Date(event.createdAt);
        totalDrowsySeconds += (end - drowsyStart) / 1000;
        drowsyStart = null;
      }
    }

    /**
     * ===============================
     * 🚀 RISK ENGINE V2
     * ===============================
     */

    let riskScore = 100;

    if (totalSessions > 0) {
      const alarmPerSession = totalAlarms / totalSessions;
      const yawnPerSession = totalYawns / totalSessions;
      const drowsyMinutes = totalDrowsySeconds / 60;

      // Strong penalty for alarms
      riskScore -= alarmPerSession * 15;

      // Medium penalty for yawns
      riskScore -= yawnPerSession * 5;

      // Exponential penalty for long drowsiness
      riskScore -= Math.pow(drowsyMinutes, 1.2) * 3;

      // Bonus for clean sessions
      if (totalAlarms === 0 && totalDrowsySeconds === 0) {
        riskScore += 5;
      }
    }

    // Clamp
    if (riskScore > 100) riskScore = 100;
    if (riskScore < 0) riskScore = 0;

    let riskCategory = "SAFE";
    if (riskScore < 50) riskCategory = "CRITICAL";
    else if (riskScore < 65) riskCategory = "HIGH RISK";
    else if (riskScore < 80) riskCategory = "MODERATE";
    else if (riskScore < 90) riskCategory = "GOOD";

    const metrics = {
      totalSessions,
      totalYawns,
      totalAlarms,
      totalDrowsySeconds: Math.round(totalDrowsySeconds),
      riskScore: Math.round(riskScore),
      riskCategory,
    };

    res.json({
      driver,
      metrics,
      sessions,
      events,
    });

  } catch (err) {
    console.error("Analytics error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * ===============================
 * AI REPORT (Uses V2 Score)
 * ===============================
 */
router.get(
  "/driver/:employeeId/ai-report",
  authMiddleware,
  async (req, res) => {
    try {
      if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      const { employeeId } = req.params;

      const driver = await User.findOne(
        { employeeId, role: "driver" },
        { passwordHash: 0 }
      );

      if (!driver) {
        return res.status(404).json({ message: "Driver not found" });
      }

      const sessions = await Session.find({ employeeId });
      const sessionIds = sessions.map((s) => s._id);

      const events = await EventLog.find({
        sessionId: { $in: sessionIds },
      });

      const totalSessions = sessions.length;
      const totalYawns = events.filter(e => e.eventType === "YAWN").length;
      const totalAlarms = events.filter(e => e.eventType === "ALARM").length;

      let totalDrowsySeconds = 0;
      let drowsyStart = null;

      for (let event of events) {
        if (event.eventType === "DROWSY_START") {
          drowsyStart = new Date(event.createdAt);
        }
        if (event.eventType === "DROWSY_END" && drowsyStart) {
          const end = new Date(event.createdAt);
          totalDrowsySeconds += (end - drowsyStart) / 1000;
          drowsyStart = null;
        }
      }

      // Same Risk Engine V2 logic
      let riskScore = 100;

      if (totalSessions > 0) {
        const alarmPerSession = totalAlarms / totalSessions;
        const yawnPerSession = totalYawns / totalSessions;
        const drowsyMinutes = totalDrowsySeconds / 60;

        riskScore -= alarmPerSession * 15;
        riskScore -= yawnPerSession * 5;
        riskScore -= Math.pow(drowsyMinutes, 1.2) * 3;

        if (totalAlarms === 0 && totalDrowsySeconds === 0) {
          riskScore += 5;
        }
      }

      if (riskScore > 100) riskScore = 100;
      if (riskScore < 0) riskScore = 0;

      let riskCategory = "SAFE";
      if (riskScore < 50) riskCategory = "CRITICAL";
      else if (riskScore < 65) riskCategory = "HIGH RISK";
      else if (riskScore < 80) riskCategory = "MODERATE";
      else if (riskScore < 90) riskCategory = "GOOD";

      const metrics = {
        totalSessions,
        totalYawns,
        totalAlarms,
        totalDrowsySeconds: Math.round(totalDrowsySeconds),
        riskScore: Math.round(riskScore),
        riskCategory,
      };

      const aiReport = await generateDriverAssessment(driver, metrics);

      res.json({
        driver,
        metrics,
        aiReport,
      });

    } catch (err) {
      console.error("AI Report Error:", err.message);
      res.status(500).json({ message: "AI generation failed" });
    }
  }
);

module.exports = router;
