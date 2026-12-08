import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { orderItems, orders, tickets } from "../../database/schema";

export default defineEventHandler(async (event) => {
  const body = await readBody(event).catch(() => ({}));
  const config = useRuntimeConfig();
  const serverKey = (
    process.env.MIDTRANS_SERVER_KEY ||
    config.midtransServerKey ||
    ""
  ).trim();

  const {
    order_id: orderCode,
    status_code: statusCode,
    gross_amount: grossAmount,
    signature_key: signatureKey,
    transaction_status: transactionStatus,
    fraud_status: fraudStatus,
    payment_type: paymentType,
  } = body || {};

  console.log("[MIDTRANS WEBHOOK MASUK]", {
    orderCode,
    transactionStatus,
    statusCode,
    grossAmount,
  });

  if (!orderCode || String(orderCode).startsWith("payment_notif_test_")) {
    return { received: true, message: "Webhook endpoint active" };
  }

  // 1. Verifikasi Signature Key SHA-512
  const expectedSignature = crypto
    .createHash("sha512")
    .update(`${orderCode}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");

  if (signatureKey !== expectedSignature) {
    console.error("[MIDTRANS WEBHOOK] Signature tidak cocok!", {
      serverKeyPrefix: serverKey.slice(0, 12),
    });
    throw createError({
      statusCode: 403,
      statusMessage: "Invalid Midtrans Signature",
    });
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderCode, orderCode))
    .limit(1);

  if (!order) {
    return { received: true, message: "Order not found" };
  }

  if (order.paymentStatus === "paid") {
    return { received: true, status: "already_paid" };
  }

  const isSuccess =
    (transactionStatus === "capture" &&
      (!fraudStatus || fraudStatus === "accept")) ||
    transactionStatus === "settlement";

  if (isSuccess) {
    await db
      .update(orders)
      .set({
        paymentStatus: "paid",
        escrowStatus: "held",
        paymentMethod: paymentType || "midtrans",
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
    console.log(
      "[MIDTRANS WEBHOOK] Berhasil terbitkan tiket untuk:",
      orderCode,
    );
  } else if (transactionStatus === "expire") {
    await db
      .update(orders)
      .set({ paymentStatus: "expired" })
      .where(eq(orders.id, order.id));
  } else if (transactionStatus === "cancel" || transactionStatus === "deny") {
    await db
      .update(orders)
      .set({ paymentStatus: "failed" })
      .where(eq(orders.id, order.id));
  }

  return { received: true };
});
