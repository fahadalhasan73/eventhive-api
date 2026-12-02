
import type { ErrorRequestHandler } from "express";

import { AppError } from "../utils/AppError.js";

export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req,
  res,
  _next
) => {
  // Known application errors
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  // PostgreSQL unique constraint violation
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    err.code === "23505"
  ) {
    res.status(409).json({
      success: false,
      message: "Email already registered",
    });
    return;
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON body",
    });
    return;
  }

  // Unexpected server errors
  console.error("Unexpected server error:", err);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
