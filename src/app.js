const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const { connectDb } = require("./config/connectDb.js");
const router = require("./routes/index.js");
const db = require("./models/index.js");
const path = require("path");

const app = express();

// ✅ Allowed domains
const allowedOrigins = [
   "https://zbazarbd.com",
   "https://www.zbazarbd.com",
   "https://admin.zbazarbd.com",
   "http://localhost:3000",
   "http://localhost:8080",
   "http://localhost:5000"
];

const corsOptions = {
   origin: function (origin, callback) {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
         callback(null, true);
      } else {
         callback(new Error("Not allowed by CORS"));
      }
   },
   credentials: true,
   optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));

// ✅ Disable caching for API responses
app.use((req, res, next) => {
   res.set("Cache-Control", "no-store");
   next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

const startServer = async () => {
   await connectDb();
   await db.init();
};

startServer();

app.use("/api/v1", router);

app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/", (req, res) => {
   res.json({ message: "Welcome to API SERVER" });
});

module.exports = { app };
