import { desc, eq, isNull } from "drizzle-orm";
import { events, organizerProfiles, users } from "../../../database/schema";

export default defineEventHandler(async () => {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      createdAt: users.createdAt,
      brandName: organizerProfiles.brandName,
      contactPhone: organizerProfiles.contactPhone,
      bankName: organizerProfiles.bankName,
      accountNumber: organizerProfiles.accountNumber,
      accountHolderName: organizerProfiles.accountHolderName,
    })
    .from(users)
    .leftJoin(organizerProfiles, eq(organizerProfiles.userId, users.id))
    .where(eq(users.role, "ORGANIZER"))
    .orderBy(desc(users.createdAt));

  const allEvents = await db
    .select({
      id: events.id,
      userId: events.userId,
      status: events.status,
    })
    .from(events)
    .where(isNull(events.deletedAt));

  return rows.map((eo) => {
    const eoEvents = allEvents.filter((e) => e.userId === eo.id);
    return {
      ...eo,
      displayName: eo.brandName || eo.name,
      hasBankAccount: Boolean(eo.bankName && eo.accountNumber),
      eventsCount: eoEvents.length,
      publishedEventsCount: eoEvents.filter((e) => e.status === "published")
        .length,
    };
  });
});
