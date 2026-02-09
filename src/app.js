const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth.routes");
const testRoutes = require("./routes/test.routes");
const logRoutes = require("./routes/log.routes");
const adminRoutes = require("./routes/admin.routes");

const app = express();

/* =========================================
   CORS CONFIGURATION (Production Safe)
========================================= */

const allowedOrigins = [
  "http://localhost:3000",
  process.env.FRONTEND_URL,
];

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl)
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      } else {
        return callback(
          new Error("CORS not allowed for this origin"),
          false
        );
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

/* =========================================
   MIDDLEWARE
========================================= */

app.use(express.json());

/* =========================================
   ROUTES
========================================= */

app.use("/api/auth", authRoutes);
app.use("/api/test", testRoutes);
app.use("/api/logs", logRoutes);
app.use("/api/admin", adminRoutes);

/* =========================================
   HEALTH CHECK
========================================= */

app.get("/", (req, res) => {
  res.json({ message: "Drowsy backend is running 🚀" });
});

/* =========================================
   404 HANDLER
========================================= */

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

/* =========================================
   GLOBAL ERROR HANDLER
========================================= */

app.use((err, req, res, next) => {
  console.error("Global Error:", err.message);
  res.status(500).json({ message: "Internal server error" });
});

module.exports = app;
