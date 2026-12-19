const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);

// Must be the last middleware so it catches errors from everything above
app.use(errorHandler);

module.exports = app;