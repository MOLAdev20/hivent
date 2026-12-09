import { eq } from "drizzle-orm";
import { users } from "../database/schema";

export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname;
  const token = getCookie(event, "auth_token");

  // 1. Decode & verifikasi JWT jika cookie auth_token tersedia
  if (token) {
    const payload = await verifyToken(token);

    if (payload?.userId) {
      const [dbUser] = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
        })
        .from(users)
        .where(eq(users.id, payload.userId))
        .limit(1);

      if (dbUser) {
        event.context.user = dbUser;
      }
    }
  }

  // 2. Otorisasi ketat untuk seluruh endpoint API Organizer
  if (path.startsWith("/api/organizer")) {
    if (!event.context.user) {
      throw createError({
        statusCode: 401,
        statusMessage: "Unauthorized: Silakan login terlebih dahulu.",
      });
    }

    if (
      event.context.user.role !== "ORGANIZER" &&
      event.context.user.role !== "ADMIN"
    ) {
      throw createError({
        statusCode: 403,
        statusMessage: "Forbidden: Akses khusus akun Event Organizer.",
      });
    }
  }
  // 3. Otorisasi ketat khusus role ADMIN (Aplikator)
  if (path.startsWith("/api/admin")) {
    if (!event.context.user) {
      throw createError({
        statusCode: 401,
        statusMessage: "Unauthorized: Silakan login terlebih dahulu.",
      });
    }

    if (event.context.user.role !== "ADMIN") {
      throw createError({
        statusCode: 403,
        statusMessage: "Forbidden: Akses khusus Admin Hivent.",
      });
    }
  }
});
