import type { PoolClient } from "pg";
import { pool } from "../../config/db.js";
import type {
  BookingEventRow,
  BookingRow,
  UserBooking,
} from "./booking.types.js";

/** Lock the event BEFORE changing any booking or seat count.
 *  Event update/delete uses this same lock order. */
export async function lockEventForBooking(
  eventId: number,
  client: PoolClient
): Promise<BookingEventRow | null> {
  const result = await client.query<BookingEventRow>(
    `SELECT id, organizer_id, date, available_seats
     FROM events WHERE id = $1 FOR UPDATE`,
    [eventId]
  );
  return result.rows[0] ?? null;
}

export async function decreaseAvailableSeats(
  eventId: number,
  tickets: number,
  client: PoolClient
): Promise<void> {
  await client.query(
    `UPDATE events
     SET available_seats = available_seats - $2,
         updated_at = NOW()
     WHERE id = $1`,
    [eventId, tickets]
  );
}

export async function increaseAvailableSeats(
  eventId: number,
  tickets: number,
  client: PoolClient
): Promise<void> {
  await client.query(
    `UPDATE events
     SET available_seats = available_seats + $2,
         updated_at = NOW()
     WHERE id = $1`,
    [eventId, tickets]
  );
}

/** Calculate price in PostgreSQL NUMERIC, avoiding JS floating point rounding. */
export async function insertBooking(
  eventId: number,
  attendeeId: number,
  tickets: number,
  client: PoolClient
): Promise<BookingRow> {
  const result = await client.query<BookingRow>(
    `INSERT INTO bookings
       (event_id, attendee_id, tickets_booked, total_price, status)
     SELECT id, $2::integer, $3::integer, price * $3::integer, 'confirmed'
     FROM events WHERE id = $1
     RETURNING
       id, event_id, attendee_id, tickets_booked,
       total_price, status, created_at, updated_at`,
    [eventId, attendeeId, tickets]
  );

  const booking = result.rows[0];
  if (!booking) throw new Error("Booking insertion failed");
  return booking;
}

/** Fetch only the logged-in user's bookings. Shape matches the README. */
export async function findUserBookings(
  attendeeId: number
): Promise<UserBooking[]> {
  const result = await pool.query<UserBooking>(
    `SELECT
       b.id,
       json_build_object(
         'id', e.id,
         'title', e.title,
         'date', e.date,
         'location', e.location
       ) AS event,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId]
  );
  return result.rows;
}

/** Non-locking lookup to learn the event id; re-read under lock below. */
export async function findBookingForCancellation(
  bookingId: number,
  client: PoolClient
): Promise<BookingRow | null> {
  const result = await client.query<BookingRow>(
    `SELECT id, event_id, attendee_id, tickets_booked,
            total_price, status, created_at, updated_at
     FROM bookings WHERE id = $1`,
    [bookingId]
  );
  return result.rows[0] ?? null;
}

/** Lock booking only AFTER its parent event has been locked. */
export async function lockBookingForCancellation(
  bookingId: number,
  client: PoolClient
): Promise<BookingRow | null> {
  const result = await client.query<BookingRow>(
    `SELECT id, event_id, attendee_id, tickets_booked,
            total_price, status, created_at, updated_at
     FROM bookings WHERE id = $1 FOR UPDATE`,
    [bookingId]
  );
  return result.rows[0] ?? null;
}

export async function markBookingCancelled(
  bookingId: number,
  client: PoolClient
): Promise<BookingRow> {
  const result = await client.query<BookingRow>(
    `UPDATE bookings
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1
     RETURNING
       id, event_id, attendee_id, tickets_booked,
       total_price, status, created_at, updated_at`,
    [bookingId]
  );

  const booking = result.rows[0];
  if (!booking) throw new Error("Booking cancellation failed");
  return booking;
}
