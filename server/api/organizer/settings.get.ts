import { eq } from "drizzle-orm";
import { organizerProfiles, users } from "../../database/schema";

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id;
  if (!organizerId) {
    throw createError({ statusCode: 401, statusMessage: "Sesi tidak valid." });
  }

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
    })
    .from(users)
    .where(eq(users.id, organizerId))
    .limit(1);

  const [profile] = await db
    .select()
    .from(organizerProfiles)
    .where(eq(organizerProfiles.userId, organizerId))
    .limit(1);

  return {
    user,
    profile: profile ?? null,
  };
});
