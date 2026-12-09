import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { events, orders, tickets } from "../../../../database/schema";

const statusSchema = z.object({
  status: z.enum(["draft", "published", "completed", "cancelled"]),
  refundHeldOrders: z.boolean().optional().default(false),
});

export default defineEventHandler(async (event) => {
  const eventId = Number(getRouterParam(event, "id"));
  if (!eventId || Number.isNaN(eventId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID acara tidak valid.",
    });
  }

  const body = await readBody(event);
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: "Permintaan tidak valid.",
    });
  }

  // 1. Update status acara
  await db
    .update(events)
    .set({ status: parsed.data.status })
    .where(eq(events.id, eventId));

  // 2. Jika dibatalkan dengan opsi refund massal dana tertahan
  if (parsed.data.status === "cancelled" && parsed.data.refundHeldOrders) {
    const heldOrders = await db
      .select({ id: orders.id })
      .from(orders)
      .where(
        and(
          eq(orders.eventId, eventId),
          eq(orders.paymentStatus, "paid"),
          eq(orders.escrowStatus, "held"),
        ),
      );

    if (heldOrders.length > 0) {
      await db
        .update(orders)
        .set({ escrowStatus: "refunded" })
        .where(
          and(
            eq(orders.eventId, eventId),
            eq(orders.paymentStatus, "paid"),
            eq(orders.escrowStatus, "held"),
          ),
        );

      for (const ord of heldOrders) {
        await db
          .update(tickets)
          .set({ status: "cancelled" })
          .where(and(eq(tickets.orderId, ord.id), eq(tickets.status, "valid")));
      }
    }
  }

  return {
    success: true,
    status: parsed.data.status,
  };
});
