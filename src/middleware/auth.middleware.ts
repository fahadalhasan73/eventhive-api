
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

import type { UserRole } from "../modules/auth/auth.types.js";

// Verify authentication token
export const authMiddleware: RequestHandler = (
  req,
  _res,
  next
) => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    return next(new AppError("Unauthorized", 401));
  }

  const parts = authorization.trim().split(/\s+/);

  let token: string;

  if (parts.length === 1) {
    token = parts[0];
  } else if (
    parts.length === 2 &&
    /^Bearer$/i.test(parts[0])
  ) {
    token = parts[1];
  } else {
    return next(new AppError("Unauthorized", 401));
  }

  if (!token) {
    return next(new AppError("Unauthorized", 401));
  }

  let decoded: string | jwt.JwtPayload;

  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    return next(new AppError("Unauthorized", 401));
  }

  if (
    typeof decoded === "string" ||
    !Number.isSafeInteger(decoded.id) ||
    decoded.id <= 0 ||
    (decoded.role !== "attendee" &&
      decoded.role !== "organizer")
  ) {
    return next(new AppError("Unauthorized", 401));
  }

  req.user = {
    id: decoded.id as number,
    role: decoded.role as UserRole,
  };

  next();
};

// Restrict access based on user roles
export const authorizeRoles = (
  ...allowedRoles: UserRole[]
): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError("Forbidden", 403));
    }

    next();
  };
};
