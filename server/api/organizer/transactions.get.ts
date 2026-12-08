import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { events, orderItems, orders, ticketTypes } from "../../database/schema";

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id;
  if (!organizerId) {
    throw createError({ statusCode: 401, statusMessage: "Sesi tidak valid." });
  }

  // Ambil daftar acara milik EO untuk opsi filter dropdown
  const organizerEvents = await db
    .select({
      id: events.id,
      title: events.title,
    })
    .from(events)
    .where(and(eq(events.userId, organizerId), isNull(events.deletedAt)))
    .orderBy(desc(events.createdAt));

  // Ambil semua order dari acara milik EO ini
  const orderRows = await db
    .select({
      id: orders.id,
      orderCode: orders.orderCode,
      eventId: orders.eventId,
      eventTitle: events.title,
      customerName: orders.customerName,
      customerEmail: orders.customerEmail,
      customerPhone: orders.customerPhone,
      totalAmount: orders.totalAmount,
      paymentStatus: orders.paymentStatus,
      escrowStatus: orders.escrowStatus,
      paymentMethod: orders.paymentMethod,
      paidAt: orders.paidAt,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(events, eq(orders.eventId, events.id))
    .where(eq(events.userId, organizerId))
    .orderBy(desc(orders.createdAt));

  // Ambil rincian item tiket untuk setiap order
  const orderIds = orderRows.map((o) => o.id);
  const itemsByOrderId = new Map<
    number,
    Array<{
      id: number;
      ticketTypeName: string;
      quantity: number;
      unitPrice: string;
      subtotal: string;
    }>
  >();

  if (orderIds.length > 0) {
    const itemRows = await db
      .select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        ticketTypeName: ticketTypes.name,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPrice,
        subtotal: orderItems.subtotal,
      })
      .from(orderItems)
      .innerJoin(ticketTypes, eq(orderItems.ticketTypeId, ticketTypes.id))
      .where(inArray(orderItems.orderId, orderIds));

    for (const row of itemRows) {
      const list = itemsByOrderId.get(row.orderId) ?? [];
      list.push({
        id: row.id,
        ticketTypeName: row.ticketTypeName,
        quantity: row.quantity,
        unitPrice: row.unitPrice,
        subtotal: row.subtotal,
      });
      itemsByOrderId.set(row.orderId, list);
    }
  }

  const transactions = orderRows.map((o) => {
    const items = itemsByOrderId.get(o.id) ?? [];
    const totalTickets = items.reduce((sum, i) => sum + i.quantity, 0);
    return {
      ...o,
      totalTickets,
      items,
    };
  });

  // Hitung ringkasan KPI
  const paidOrders = transactions.filter((t) => t.paymentStatus === "paid");
  const grossRevenue = paidOrders.reduce(
    (sum, t) => sum + Number(t.totalAmount || 0),
    0,
  );
  const escrowHeldAmount = paidOrders
    .filter((t) => t.escrowStatus === "held")
    .reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);
  const releasedAmount = paidOrders
    .filter((t) => t.escrowStatus === "released")
    .reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);
  const totalTicketsSold = paidOrders.reduce(
    (sum, t) => sum + t.totalTickets,
    0,
  );

  return {
    events: organizerEvents,
    summary: {
      grossRevenue,
      escrowHeldAmount,
      releasedAmount,
      paidTransactionsCount: paidOrders.length,
      totalTicketsSold,
    },
    transactions,
  };
});
