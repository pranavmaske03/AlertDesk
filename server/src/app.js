const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const alertRoutes = require("./routes/alerts");
const userRoutes = require("./routes/users");
const statsRoutes = require("./routes/stats");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/users", userRoutes);
app.use("/api/stats", statsRoutes);

app.use(errorHandler);

module.exports = app;