import { and, desc, eq, isNull } from "drizzle-orm";
import {
  events,
  orders,
  organizerProfiles,
  users,
} from "../../../../database/schema";

export default defineEventHandler(async (event) => {
  const userId = Number(getRouterParam(event, "id"));
  if (!userId || Number.isNaN(userId)) {
    throw createError({ statusCode: 400, statusMessage: "ID EO tidak valid." });
  }

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    throw createError({
      statusCode: 404,
      statusMessage: "Akun EO tidak ditemukan.",
    });
  }

  const [profile] = await db
    .select()
    .from(organizerProfiles)
    .where(eq(organizerProfiles.userId, userId))
    .limit(1);

  const eoEvents = await db
    .select({
      id: events.id,
      title: events.title,
      bannerUrl: events.bannerUrl,
      category: events.category,
      startDatetime: events.startDatetime,
      endDatetime: events.endDatetime,
      locationType: events.locationType,
      venueName: events.venueName,
      city: events.city,
      status: events.status,
    })
    .from(events)
    .where(and(eq(events.userId, userId), isNull(events.deletedAt)))
    .orderBy(desc(events.startDatetime));

  const paidOrders = await db
    .select({
      totalAmount: orders.totalAmount,
      escrowStatus: orders.escrowStatus,
    })
    .from(orders)
    .innerJoin(events, eq(orders.eventId, events.id))
    .where(and(eq(events.userId, userId), eq(orders.paymentStatus, "paid")));

  const totalRevenue = paidOrders
    .filter((o) => o.escrowStatus !== "refunded")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return {
    user,
    profile: profile ?? null,
    summary: {
      eventsCount: eoEvents.length,
      totalRevenue,
    },
    events: eoEvents,
  };
});
