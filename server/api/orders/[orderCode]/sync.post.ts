import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { orderItems, orders, tickets } from "../../../database/schema";

export default defineEventHandler(async (event) => {
  const currentUser = event.context.user;
  if (!currentUser?.id) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  const orderCode = getRouterParam(event, "orderCode");
  if (!orderCode) {
    throw createError({
      statusCode: 400,
      statusMessage: "Kode pesanan tidak valid",
    });
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(
      and(eq(orders.orderCode, orderCode), eq(orders.userId, currentUser.id)),
    )
    .limit(1);

  if (!order) {
    throw createError({
      statusCode: 404,
      statusMessage: "Pesanan tidak ditemukan",
    });
  }

  if (order.paymentStatus === "paid") {
    return { status: "paid" };
  }

  const config = useRuntimeConfig();
  const serverKey = (
    process.env.MIDTRANS_SERVER_KEY ||
    config.midtransServerKey ||
    ""
  ).trim();
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";

  const midtransStatusUrl = isProduction
    ? `https://api.midtrans.com/v2/${orderCode}/status`
    : `https://api.sandbox.midtrans.com/v2/${orderCode}/status`;

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

  const midtransRes = await $fetch<{
    transaction_status: string;
    fraud_status?: string;
    payment_type?: string;
  }>(midtransStatusUrl, {
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${authHeader}`,
    },
  });

  const txStatus = midtransRes.transaction_status;
  const isSuccess =
    (txStatus === "capture" &&
      (!midtransRes.fraud_status || midtransRes.fraud_status === "accept")) ||
    txStatus === "settlement";

  if (isSuccess) {
    await db
      .update(orders)
      .set({
        paymentStatus: "paid",
        escrowStatus: "held",
        paymentMethod: midtransRes.payment_type || "midtrans",
        paidAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    const existingTickets = await db
      .select({ id: tickets.id })
      .from(tickets)
      .where(eq(tickets.orderId, order.id))
      .limit(1);

    if (existingTickets.length === 0) {
      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));

      for (const item of items) {
        const ticketRows = Array.from({ length: item.quantity }).map(() => ({
          ticketCode: `TKT-${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
          orderId: order.id,
          orderItemId: item.id,
          eventId: order.eventId,
          ticketTypeId: item.ticketTypeId,
          userId: order.userId,
          attendeeName: order.customerName,
          status: "valid" as const,
        }));
        await db.insert(tickets).values(ticketRows);
      }
    }

    return { status: "paid" };
  }

  return { status: order.paymentStatus };
});
