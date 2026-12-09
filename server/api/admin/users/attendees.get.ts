import { desc, eq } from "drizzle-orm";
import { orders, tickets, users } from "../../../database/schema";

export default defineEventHandler(async () => {
  const attendeeUsers = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.role, "ATTENDEE"))
    .orderBy(desc(users.createdAt));

  const allTickets = await db
    .select({
      userId: tickets.userId,
      eventId: tickets.eventId,
      status: tickets.status,
    })
    .from(tickets);

  const paidOrders = await db
    .select({
      userId: orders.userId,
      totalAmount: orders.totalAmount,
      escrowStatus: orders.escrowStatus,
    })
    .from(orders)
    .where(eq(orders.paymentStatus, "paid"));

  return attendeeUsers.map((u) => {
    const userTickets = allTickets.filter((t) => t.userId === u.id);
    const distinctEvents = new Set(userTickets.map((t) => t.eventId));
    const totalSpent = paidOrders
      .filter((o) => o.userId === u.id && o.escrowStatus !== "refunded")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    return {
      ...u,
      totalTickets: userTickets.length,
      eventsCount: distinctEvents.size,
      totalSpent,
    };
  });
});
