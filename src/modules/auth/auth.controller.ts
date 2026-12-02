
import type { Request, Response } from "express";

import {
  registerUser,
  loginUser,
} from "./auth.service.js";

import type {
  SignupInput,
  LoginInput,
} from "./auth.validation.js";

// POST /api/v1/auth/signup
export const signup = async (
  req: Request,
  res: Response
): Promise<void> => {
  const user = await registerUser(
    req.body as SignupInput
  );

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
};

// POST /api/v1/auth/login
export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  const result = await loginUser(
    req.body as LoginInput
  );

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};
