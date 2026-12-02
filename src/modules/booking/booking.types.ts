// PostgreSQL TIMESTAMPTZ values are returned as Date objects by pg.
// PostgreSQL NUMERIC(12,2) values are returned as strings by pg.
export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
}

export interface BookingEventRow {
  id: number;
  organizer_id: number;
  date: Date;
  available_seats: number;
}

export interface UserBooking {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
}
