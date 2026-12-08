import crypto from "node:crypto";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import {
  events,
  orderItems,
  orders,
  tickets,
  ticketTypes,
} from "../database/schema";

const checkoutSchema = z.object({
  eventId: z.number().int().positive(),
  customerName: z.string().min(2, "Nama pemesan wajib diisi"),
  customerEmail: z.string().email("Email tidak valid"),
  customerPhone: z.string().min(8, "Nomor WhatsApp wajib diisi"),
  items: z
    .array(
      z.object({
        ticketTypeId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1, "Pilih minimal 1 tiket"),
});

export default defineEventHandler(async (event) => {
  const currentUser = event.context.user;
  if (!currentUser?.id) {
    throw createError({
      statusCode: 401,
      statusMessage: "Silakan login terlebih dahulu.",
    });
  }

  const body = await readBody(event);
  const parsed = checkoutSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage:
        parsed.error.issues[0]?.message || "Data pesanan tidak valid.",
    });
  }

  const { eventId, customerName, customerEmail, customerPhone, items } =
    parsed.data;

  // 1. Pastikan event valid & berstatus published
  const [eventRecord] = await db
    .select()
    .from(events)
    .where(
      and(
        eq(events.id, eventId),
        eq(events.status, "published"),
        isNull(events.deletedAt),
      ),
    )
    .limit(1);

  if (!eventRecord) {
    throw createError({
      statusCode: 404,
      statusMessage: "Acara tidak ditemukan atau belum dibuka.",
    });
  }

  // 2. Ambil data kategori tiket dari DB
  const ticketIds = items.map((i) => i.ticketTypeId);
  const dbTickets = await db
    .select()
    .from(ticketTypes)
    .where(
      and(eq(ticketTypes.eventId, eventId), inArray(ticketTypes.id, ticketIds)),
    );

  if (dbTickets.length !== items.length) {
    throw createError({
      statusCode: 400,
      statusMessage: "Kategori tiket tidak valid.",
    });
  }

  // Hitung tiket yang sudah terjual (dari order paid / pending)
  const soldRows = await db
    .select({
      ticketTypeId: orderItems.ticketTypeId,
      soldQty: sql<number>`COALESCE(SUM(${orderItems.quantity}), 0)`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(
      and(
        inArray(orderItems.ticketTypeId, ticketIds),
        inArray(orders.paymentStatus, ["paid", "pending"]),
      ),
    )
    .groupBy(orderItems.ticketTypeId);

  const soldMap = new Map(
    soldRows.map((r) => [r.ticketTypeId, Number(r.soldQty)]),
  );

  // 3. Validasi kuota & hitung total asli di server
  let totalAmount = 0;
  const calculatedItems = items.map((reqItem) => {
    const dbTicket = dbTickets.find((t) => t.id === reqItem.ticketTypeId)!;
    const alreadySold = soldMap.get(dbTicket.id) ?? 0;
    const remaining = dbTicket.quota - alreadySold;

    if (reqItem.quantity > remaining) {
      throw createError({
        statusCode: 400,
        statusMessage: `Kuota tiket "${dbTicket.name}" tidak mencukupi (tersisa ${Math.max(0, remaining)}).`,
      });
    }

    if (reqItem.quantity > dbTicket.maxPurchase) {
      throw createError({
        statusCode: 400,
        statusMessage: `Maksimal pembelian "${dbTicket.name}" adalah ${dbTicket.maxPurchase} tiket.`,
      });
    }

    const unitPrice = Number(dbTicket.price || 0);
    const subtotal = unitPrice * reqItem.quantity;
    totalAmount += subtotal;

    return {
      ticketTypeId: dbTicket.id,
      name: dbTicket.name,
      quantity: reqItem.quantity,
      unitPrice,
      subtotal,
    };
  });

  const orderCode = `HIV-${Date.now()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const isFreeOrder = totalAmount <= 0;

  // 4. Simpan Order & Order Items
  const [insertedOrder] = await db.insert(orders).values({
    orderCode,
    userId: currentUser.id,
    eventId,
    customerName: customerName.trim(),
    customerEmail: customerEmail.trim(),
    customerPhone: customerPhone.trim(),
    totalAmount: totalAmount.toFixed(2),
    paymentStatus: isFreeOrder ? "paid" : "pending",
    escrowStatus: "none",
    paymentMethod: isFreeOrder ? "free_ticket" : null,
    paidAt: isFreeOrder ? new Date() : null,
  });

  const orderId = Number(insertedOrder.insertId);

  for (const item of calculatedItems) {
    const [insertedItem] = await db.insert(orderItems).values({
      orderId,
      ticketTypeId: item.ticketTypeId,
      quantity: item.quantity,
      unitPrice: item.unitPrice.toFixed(2),
      subtotal: item.subtotal.toFixed(2),
    });

    if (isFreeOrder) {
      const orderItemId = Number(insertedItem.insertId);
      const ticketRows = Array.from({ length: item.quantity }).map(() => ({
        ticketCode: `TKT-${crypto.randomBytes(5).toString("hex").toUpperCase()}`,
        orderId,
        orderItemId,
        eventId,
        ticketTypeId: item.ticketTypeId,
        userId: currentUser.id,
        attendeeName: customerName.trim(),
        status: "valid" as const,
      }));
      await db.insert(tickets).values(ticketRows);
    }
  }

  if (isFreeOrder) {
    return {
      isFree: true,
      orderCode,
      snapToken: null,
    };
  }

  // 5. Request Snap Token ke Midtrans API
  const config = useRuntimeConfig();
  const serverKey = (
    process.env.MIDTRANS_SERVER_KEY ||
    config.midtransServerKey ||
    ""
  ).trim();

  if (!serverKey) {
    throw createError({
      statusCode: 500,
      statusMessage:
        "MIDTRANS_SERVER_KEY terbaca kosong. Pastikan ada di .env dan restart server.",
    });
  }

  // Otomatis deteksi endpoint Sandbox vs Production dari awalan Server Key
  const isSandboxKey = serverKey.startsWith("SB-Mid-server-");
  const midtransBaseUrl = isSandboxKey
    ? "https://app.sandbox.midtrans.com/snap/v1/transactions"
    : "https://app.midtrans.com/snap/v1/transactions";

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

  try {
    const snapResponse = await $fetch<{ token: string; redirect_url: string }>(
      midtransBaseUrl,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Basic ${authHeader}`,
        },
        body: {
          transaction_details: {
            order_id: orderCode,
            gross_amount: Math.round(totalAmount),
          },
          item_details: calculatedItems.map((i) => ({
            id: String(i.ticketTypeId),
            price: Math.round(i.unitPrice),
            quantity: i.quantity,
            name: i.name.slice(0, 50),
          })),
          customer_details: {
            first_name: customerName.trim(),
            email: customerEmail.trim(),
            phone: customerPhone.trim(),
          },
        },
      },
    );

    await db
      .update(orders)
      .set({
        snapToken: snapResponse.token,
        snapRedirectUrl: snapResponse.redirect_url,
      })
      .where(eq(orders.id, orderId));

    return {
      isFree: false,
      orderCode,
      snapToken: snapResponse.token,
    };
  } catch (err: any) {
    throw createError({
      statusCode: 502,
      statusMessage: `Midtrans Error (${err?.response?.status || 401}) | Key Prefix: "${serverKey.slice(0, 15)}..." (Len: ${serverKey.length})`,
    });
  }
});
