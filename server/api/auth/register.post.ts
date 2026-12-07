import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { users } from "../../database/schema";

const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(100),
  email: z.string().email("Format email tidak valid").max(150),
  phone: z.string().max(20).optional(),
  password: z.string().min(6, "Password minimal 6 karakter"),
  role: z.enum(["ATTENDEE", "ORGANIZER"]).default("ATTENDEE"),
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || "Data pendaftaran tidak valid.",
    });
  }

  const existing = await db.query.users.findFirst({
    where: eq(users.email, parsed.data.email),
  });

  if (existing) {
    throw createError({
      statusCode: 409,
      statusMessage:
        "Email sudah terdaftar. Silakan gunakan email lain atau masuk.",
    });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);

  const [inserted] = await db.insert(users).values({
    name: parsed.data.name.trim(),
    email: parsed.data.email.toLowerCase().trim(),
    phone: parsed.data.phone?.trim() || null,
    passwordHash,
    role: parsed.data.role,
  });

  const userId = Number(inserted.insertId);

  const token = await signToken({
    userId,
    email: parsed.data.email.toLowerCase().trim(),
    role: parsed.data.role,
  });

  setCookie(event, "auth_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });

  return {
    user: {
      id: userId,
      name: parsed.data.name.trim(),
      email: parsed.data.email.toLowerCase().trim(),
      role: parsed.data.role,
    },
  };
});
