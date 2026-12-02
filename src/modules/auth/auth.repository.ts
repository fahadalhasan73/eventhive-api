
import { pool } from "../../config/db.js";

import type {
  UserRole,
  UserRow,
  PublicUser,
} from "./auth.types.js";

// Find an existing user by email
export const findUserByEmail = async (
  email: string
): Promise<UserRow | null> => {
  const result = await pool.query<UserRow>(
    `SELECT
       id,
       name,
       email,
       password,
       role,
       created_at,
       updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  return result.rows[0] ?? null;
};

// Insert a newly registered user
export const insertUser = async (
  name: string,
  email: string,
  hashedPassword: string,
  role: UserRole
): Promise<PublicUser> => {
  const result = await pool.query<PublicUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING
       id,
       name,
       email,
       role,
       created_at,
       updated_at`,
    [name, email, hashedPassword, role]
  );

  const user = result.rows[0];

  if (!user) {
    throw new Error("User insertion failed");
  }

  return user;
};
