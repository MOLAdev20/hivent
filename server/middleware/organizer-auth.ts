import { eq } from "drizzle-orm";
import { users } from "../database/schema";

export default defineEventHandler(async (event) => {
  const path = getRequestURL(event).pathname;

  if (!path.startsWith("/api/organizer")) {
    return;
  }

  // Ambil sesi menggunakan helper getSession dari server/utils
  const session = await getSession(event);
  const sessionUser = session?.user ?? session;

  if (!sessionUser?.id) {
    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized: Silakan login terlebih dahulu.",
    });
  }

  // Verifikasi role langsung dari database
  const [dbUser] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, Number(sessionUser.id)))
    .limit(1);

  if (!dbUser) {
    throw createError({
      statusCode: 401,
      statusMessage: "Sesi tidak valid atau akun tidak ditemukan.",
    });
  }

  if (dbUser.role !== "ORGANIZER" && dbUser.role !== "ADMIN") {
    throw createError({
      statusCode: 403,
      statusMessage: "Forbidden: Akses khusus akun Event Organizer.",
    });
  }

  event.context.user = dbUser;
});
