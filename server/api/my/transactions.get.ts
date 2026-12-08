import { desc, eq } from "drizzle-orm";
import { events, orders } from "../../database/schema";

export default defineEventHandler(async (event) => {
  const currentUser = event.context.user;
  if (!currentUser?.id) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  return await db
    .select({
      id: orders.id,
      orderCode: orders.orderCode,
      totalAmount: orders.totalAmount,
      paymentStatus: orders.paymentStatus,
      escrowStatus: orders.escrowStatus,
      snapToken: orders.snapToken,
      paymentMethod: orders.paymentMethod,
      createdAt: orders.createdAt,
      eventTitle: events.title,
      eventSlug: events.slug,
      eventStart: events.startDatetime,
    })
    .from(orders)
    .innerJoin(events, eq(orders.eventId, events.id))
    .where(eq(orders.userId, currentUser.id))
    .orderBy(desc(orders.createdAt));
});
