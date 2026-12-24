import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Request, type Response } from "express";
import globalErrorHandler from "./app/middlewares/globalErrorHandler";
import { router } from "./app/routes";
import { EnvVars } from "./config/env";

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = EnvVars.ALLOWED_ORIGINS.split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cookieParser());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1", router);

app.get("/", (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: "Easyness Boutique Store API is running",
    version: "1.0.0",
  });
});

app.use(globalErrorHandler);

export default app;
