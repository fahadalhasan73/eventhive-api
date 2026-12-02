import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import type { CreateBookingInput } from "./booking.validation.js";
import {
  cancelBooking,
  createBooking,
  getMyBookings,
  parseBookingId,
} from "./booking.service.js";

export async function create(req: Request, res: Response): Promise<void> {
  if (!req.user) throw new AppError("Unauthorized", 401);
  const booking = await createBooking(req.body as CreateBookingInput, req.user.id);
  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
}

export async function list(req: Request, res: Response): Promise<void> {
  if (!req.user) throw new AppError("Unauthorized", 401);
  const bookings = await getMyBookings(req.user.id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
}

export async function cancel(req: Request, res: Response): Promise<void> {
  if (!req.user) throw new AppError("Unauthorized", 401);
  const bookingId = parseBookingId(req.params.id);
  const booking = await cancelBooking(bookingId, req.user.id);
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
}
