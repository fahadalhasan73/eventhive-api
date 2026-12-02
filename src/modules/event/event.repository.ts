import type { PoolClient } from "pg";
import { pool } from "../../config/db.js";
import type { CreateEventInput, UpdateEventInput } from "./event.validation.js";
import type { EventRow, EventWithOrganizer } from "./event.types.js";

export async function insertEvent(
  data: CreateEventInput,
  organizerId: number
): Promise<EventRow> {
  const result = await pool.query<EventRow>(
    `INSERT INTO events
      (title, description, category, date, location,
       total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [data.title, data.description, data.category, data.date, data.location,
     data.total_seats, data.price, organizerId]
  );
  return result.rows[0];
}

export async function findAllEvents(search?: string): Promise<EventRow[]> {
  if (search === undefined || search.trim() === "") {
    const result = await pool.query<EventRow>(
      "SELECT * FROM events ORDER BY created_at DESC, id DESC"
    );
    return result.rows;
  }
  const result = await pool.query<EventRow>(
    `SELECT * FROM events
     WHERE title ILIKE '%' || $1 || '%'
        OR description ILIKE '%' || $1 || '%'
     ORDER BY created_at DESC, id DESC`,
    [search.trim()]
  );
  return result.rows;
}

export async function findEventWithOrganizer(
  id: number
): Promise<EventWithOrganizer | null> {
  const result = await pool.query<EventWithOrganizer>(
    `SELECT e.*,
       json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
}

// Lock the event row so a concurrent booking or update cannot change
// its seat inventory while we're checking the business rules.
export async function lockEvent(
  id: number,
  client: PoolClient
): Promise<EventRow | null> {
  const result = await client.query<EventRow>(
    "SELECT * FROM events WHERE id = $1 FOR UPDATE",
    [id]
  );
  return result.rows[0] ?? null;
}

export async function countConfirmedTickets(
  eventId: number,
  client: PoolClient
): Promise<number> {
  const result = await client.query<{ sold: number }>(
    `SELECT COALESCE(SUM(tickets_booked), 0)::integer AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );
  return result.rows[0].sold;
}

// Only these fixed, internal column names may enter the SQL statement.
const editableColumns = [
  "title", "description", "category", "date", "location", "total_seats", "price"
] as const;

export async function updateEventRecord(
  id: number,
  data: UpdateEventInput,
  newAvailableSeats: number | undefined,
  client: PoolClient
): Promise<EventRow> {
  const assignments: string[] = [];
  const values: Array<string | number> = [];

  for (const column of editableColumns) {
    const value = data[column];
    if (value !== undefined) {
      values.push(value);
      assignments.push(`${column} = $${values.length}`);
    }
  }

  if (newAvailableSeats !== undefined) {
    values.push(newAvailableSeats);
    assignments.push(`available_seats = $${values.length}`);
  }

  values.push(id);
  const result = await client.query<EventRow>(
    `UPDATE events
     SET ${assignments.join(", ")}, updated_at = NOW()
     WHERE id = $${values.length}
     RETURNING *`,
    values
  );
  return result.rows[0];
}

export async function eventHasConfirmedBookings(
  eventId: number,
  client: PoolClient
): Promise<boolean> {
  const result = await client.query<{ has_confirmed: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'
     ) AS has_confirmed`,
    [eventId]
  );
  return result.rows[0].has_confirmed;
}

export async function deleteEventRecord(
  id: number,
  client: PoolClient
): Promise<void> {
  await client.query("DELETE FROM events WHERE id = $1", [id]);
}
