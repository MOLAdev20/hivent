import { desc, eq, inArray } from "drizzle-orm";
import { orderItems, orders, ticketTypes } from "../../../../database/schema";

export default defineEventHandler(async (event) => {
  const eventId = Number(getRouterParam(event, "id"));
  if (!eventId || Number.isNaN(eventId)) {
    throw createError({
      statusCode: 400,
      statusMessage: "ID acara tidak valid.",
    });
  }

  const orderRows = await db
    .select({
      id: orders.id,
      orderCode: orders.orderCode,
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
    .where(eq(orders.eventId, eventId))
    .orderBy(desc(orders.createdAt));

  const orderIds = orderRows.map((o) => o.id);
  let itemsByOrder = new Map<
    number,
    Array<{
      id: number;
      ticketName: string;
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
        ticketName: ticketTypes.name,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPrice,
        subtotal: orderItems.subtotal,
      })
      .from(orderItems)
      .innerJoin(ticketTypes, eq(orderItems.ticketTypeId, ticketTypes.id))
      .where(inArray(orderItems.orderId, orderIds));

    for (const item of itemRows) {
      const existing = itemsByOrder.get(item.orderId) ?? [];
      existing.push({
        id: item.id,
        ticketName: item.ticketName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      });
      itemsByOrder.set(item.orderId, existing);
    }
  }

  const formattedOrders = orderRows.map((o) => ({
    ...o,
    items: itemsByOrder.get(o.id) ?? [],
  }));

  const paidOrders = formattedOrders.filter((o) => o.paymentStatus === "paid");

  const summary = {
    totalOrders: formattedOrders.length,
    paidOrdersCount: paidOrders.length,
    grossRevenue: paidOrders
      .filter((o) => o.escrowStatus !== "refunded")
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0),
    heldAmount: paidOrders
      .filter((o) => o.escrowStatus === "held")
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0),
    releasedAmount: paidOrders
      .filter((o) => o.escrowStatus === "released")
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0),
    refundedAmount: paidOrders
      .filter((o) => o.escrowStatus === "refunded")
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0),
  };

  return {
    summary,
    orders: formattedOrders,
  };
});
