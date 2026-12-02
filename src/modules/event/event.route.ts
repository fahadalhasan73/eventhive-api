import { Router } from "express";
import { authMiddleware, authorizeRoles } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validate.middleware.js";
import { createEventSchema, updateEventSchema } from "./event.validation.js";
import * as eventController from "./event.controller.js";

const router = Router();

router.post(
  "/", authMiddleware, authorizeRoles("organizer"),
  validateBody(createEventSchema), eventController.create
);

router.get("/", eventController.list);
router.get("/:id", eventController.getById);

// No role middleware on these two routes: the service checks that the
// event exists (404) BEFORE checking its owner/role (403).
router.patch(
  "/:id", authMiddleware, validateBody(updateEventSchema),
  eventController.update
);
router.delete("/:id", authMiddleware, eventController.remove);

export default router;
