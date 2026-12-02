import { pool } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import type { UserRole } from "../auth/auth.types.js";
import type { CreateEventInput, UpdateEventInput } from "./event.validation.js";
import {
  insertEvent, findAllEvents, findEventWithOrganizer, lockEvent,
  countConfirmedTickets, updateEventRecord, eventHasConfirmedBookings,
  deleteEventRecord
} from "./event.repository.js";

interface Actor {
  id: number;
  role: UserRole;
}

export function parseEventId(raw: unknown): number {
  if (typeof raw !== "string" || !/^[1-9]\d*$/.test(raw)) {
    throw new AppError("Invalid event id", 400);
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id)) {
    throw new AppError("Invalid event id", 400);
  }
  return id;
}

export const createEvent = (data: CreateEventInput, organizerId: number) =>
  insertEvent(data, organizerId);

export const getAllEvents = (search?: string) => findAllEvents(search);

export async function getSingleEvent(id: number) {
  const event = await findEventWithOrganizer(id);
  if (!event) throw new AppError("Event not found", 404);
  return event;
}

function ensureOwner(actor: Actor, organizerId: number): void {
  if (actor.role !== "organizer" || actor.id !== organizerId) {
    throw new AppError("Forbidden", 403);
  }
}

export async function updateEvent(
  id: number,
  actor: Actor,
  changes: UpdateEventInput
) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await lockEvent(id, client);
    if (!current) throw new AppError("Event not found", 404);
    ensureOwner(actor, current.organizer_id);

    let newAvailableSeats: number | undefined;
    if (changes.total_seats !== undefined) {
      const sold = await countConfirmedTickets(id, client);
      if (changes.total_seats < sold) {
        throw new AppError(
          "Total seats cannot be less than confirmed tickets sold",
          400
        );
      }
      newAvailableSeats = changes.total_seats - sold;
    }

    const updated = await updateEventRecord(
      id, changes, newAvailableSeats, client
    );
    await client.query("COMMIT");
    return updated;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteEvent(id: number, actor: Actor): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await lockEvent(id, client);
    if (!current) throw new AppError("Event not found", 404);
    ensureOwner(actor, current.organizer_id);

    const hasConfirmed = await eventHasConfirmedBookings(id, client);
    if (hasConfirmed) {
      throw new AppError(
        "Cannot delete an event with confirmed bookings", 400
      );
    }
    await deleteEventRecord(id, client);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
