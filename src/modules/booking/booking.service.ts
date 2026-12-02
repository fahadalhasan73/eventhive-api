import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import type { CreateBookingInput } from "./booking.validation.js";
import {
  decreaseAvailableSeats,
  findBookingForCancellation,
  findUserBookings,
  increaseAvailableSeats,
  insertBooking,
  lockBookingForCancellation,
  lockEventForBooking,
  markBookingCancelled,
} from "./booking.repository.js";

export function parseBookingId(raw: unknown): number {
  if (typeof raw !== "string" || !/^[1-9]\d*$/.test(raw)) {
    throw new AppError("Invalid booking id", 400);
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id)) {
    throw new AppError("Invalid booking id", 400);
  }
  return id;
}

export async function createBooking(input: CreateBookingInput, userId: number) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const event = await lockEventForBooking(input.event_id, client);
    if (!event) throw new AppError("Event not found", 404);

    if (event.organizer_id === userId) {
      throw new AppError("You cannot book your own event", 403);
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError("Cannot book tickets for an event that has already started", 400);
    }
    if (event.available_seats < input.tickets_booked) {
      throw new AppError("Insufficient available seats for this event", 400);
    }

    // Both statements run on the SAME client and share the event lock.
    await decreaseAvailableSeats(input.event_id, input.tickets_booked, client);
    const booking = await insertBooking(
      input.event_id, userId, input.tickets_booked, client
    );
    await client.query("COMMIT");
    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export const getMyBookings = (userId: number) => findUserBookings(userId);

export async function cancelBooking(bookingId: number, userId: number) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Discover the parent event without locking the booking first.
    // All inventory-changing operations lock events BEFORE bookings.
    const initialBooking = await findBookingForCancellation(bookingId, client);
    if (!initialBooking) throw new AppError("Booking not found", 404);

    const event = await lockEventForBooking(initialBooking.event_id, client);
    if (!event) throw new AppError("Booking not found", 404);

    // Re-read under lock: another transaction may have cancelled it already.
    const booking = await lockBookingForCancellation(bookingId, client);
    if (!booking) throw new AppError("Booking not found", 404);

    if (booking.attendee_id !== userId) {
      throw new AppError("Forbidden", 403);
    }
    if (booking.status === "cancelled") {
      throw new AppError("Booking already cancelled", 409);
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError("Cannot cancel after the event has started", 400);
    }

    const cancelled = await markBookingCancelled(bookingId, client);
    await increaseAvailableSeats(booking.event_id, booking.tickets_booked, client);
    await client.query("COMMIT");
    return cancelled;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
