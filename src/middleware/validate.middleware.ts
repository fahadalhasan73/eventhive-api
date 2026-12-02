
import type { RequestHandler } from "express";
import type { ZodType } from "zod";

import { AppError } from "../utils/AppError.js";

export const validateBody = (
  schema: ZodType
): RequestHandler => {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));

      return next(
        new AppError("Validation Error", 400, errors)
      );
    }

    req.body = result.data;
    next();
  };
};
