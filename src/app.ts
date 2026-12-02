
import express from "express";

import authRoutes from "./modules/auth/auth.route.js";

import { errorHandler } from "./middleware/error.middleware.js";

const app = express();


app.use(express.json());


app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
    data: null,
  });
});

app.use("/api/v1/auth", authRoutes);


app.use(errorHandler);

export default app;
