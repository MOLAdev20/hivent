import { and, eq } from "drizzle-orm";
import { events, orders } from "../../../../database/schema";

export default defineEventHandler(async (event) => {
  const eventId = Number(getRouterParam(event, "id"));
  if (!eventId || Number.isNaN(eventId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID acara tidak valid.",
    });
  }

  const [targetEvent] = await db
    .select({ id: events.id, status: events.status })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (!targetEvent) {
    throw createError({
      statusCode: 404,
      statusMessage: "Acara tidak ditemukan.",
    });
  }

  // Ubah seluruh transaksi paid yang masih 'held' menjadi 'released'
  await db
    .update(orders)
    .set({ escrowStatus: "released" })
    .where(
      and(
        eq(orders.eventId, eventId),
        eq(orders.paymentStatus, "paid"),
        eq(orders.escrowStatus, "held"),
      ),
    );

  // Jika acara masih berstatus published, tandai completed
  if (targetEvent.status === "published") {
    await db
      .update(events)
      .set({ status: "completed" })
      .where(eq(events.id, eventId));
  }

  return { success: true };
});
