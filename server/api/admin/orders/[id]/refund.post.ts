import { and, eq } from "drizzle-orm";
import { orders, tickets } from "../../../../database/schema";

export default defineEventHandler(async (event) => {
  const orderId = Number(getRouterParam(event, "id"));
  if (!orderId || Number.isNaN(orderId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID pesanan tidak valid.",
    });
  }

  const [orderRecord] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!orderRecord) {
    throw createError({
      statusCode: 404,
      statusMessage: "Pesanan tidak ditemukan.",
    });
  }

  if (orderRecord.paymentStatus !== "paid") {
    throw createError({
      statusCode: 400,
      statusMessage: "Hanya pesanan yang sudah lunas yang dapat di-refund.",
    });
  }

  if (orderRecord.escrowStatus === "released") {
    throw createError({
      statusCode: 400,
      statusMessage:
        "Dana pesanan ini sudah dilepas ke EO sehingga tidak dapat di-refund.",
    });
  }

  if (orderRecord.escrowStatus === "refunded") {
    throw createError({
      statusCode: 400,
      statusMessage: "Pesanan ini sudah berstatus refunded sebelumnya.",
    });
  }

  // 1. Ubah status rekber order menjadi refunded
  await db
    .update(orders)
    .set({ escrowStatus: "refunded" })
    .where(eq(orders.id, orderId));

  // 2. Batalkan semua e-ticket milik order ini yang belum dipakai
  await db
    .update(tickets)
    .set({ status: "cancelled" })
    .where(and(eq(tickets.orderId, orderId), eq(tickets.status, "valid")));

  return {
    success: true,
    orderCode: orderRecord.orderCode,
  };
});
