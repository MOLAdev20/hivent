export default defineEventHandler(async (event) => {
  // Hanya jalankan pada endpoint /api/organizer/**
  if (!event.path.startsWith("/api/organizer")) {
    return;
  }

  const user = event.context.user;

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: "Unauthorized: Silakan login terlebih dahulu.",
    });
  }

  if (user.role !== "ORGANIZER" && user.role !== "ADMIN") {
    throw createError({
      statusCode: 403,
      statusMessage: "Forbidden: Akses khusus Event Organizer.",
    });
  }
});
