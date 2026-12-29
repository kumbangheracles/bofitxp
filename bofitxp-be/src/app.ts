import express from "express";
import router from "./routes/api";
import bodyParser from "body-parser";
import docs from "./docs/route";
import cors from "cors";
import pinoHttp from "pino-http";
import logger from "./utils/pino";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Allow requests without Origin header
    // (e.g. server-to-server, Postman)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.use(express.json());

app.use(
  pinoHttp({
    logger,
  }),
);

app.get("/", (_, res) => {
  res.status(200).json({
    message: "Server is running",
    data: null,
  });
});

app.use("/api", router);

docs(app);

export default app;
