import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validate.middleware.js";
import { createBookingSchema } from "./booking.validation.js";
import * as bookingController from "./booking.controller.js";

const router = Router();

router.post(
  "/",
  authMiddleware,
  validateBody(createBookingSchema),
  bookingController.create
);
router.get("/", authMiddleware, bookingController.list);
router.patch("/:id/cancel", authMiddleware, bookingController.cancel);

export default router;
