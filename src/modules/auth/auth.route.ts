
import { Router } from "express";

import { signup, login } from "./auth.controller.js";

import {
  signupSchema,
  loginSchema,
} from "./auth.validation.js";

import { validateBody } from "../../middleware/validate.middleware.js";

const router = Router();

// User registration
router.post(
  "/signup",
  validateBody(signupSchema),
  signup
);

// User login
router.post(
  "/login",
  validateBody(loginSchema),
  login
);

export default router;
