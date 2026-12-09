import { desc, eq, isNull } from "drizzle-orm";
import {
  events,
  orders,
  organizerProfiles,
  users,
  withdrawals,
} from "../../database/schema";

export default defineEventHandler(async () => {
  // 1. Ambil seluruh acara beserta info pemilik EO
  const eventRows = await db
    .select({
      id: events.id,
      title: events.title,
      slug: events.slug,
      startDatetime: events.startDatetime,
      endDatetime: events.endDatetime,
      status: events.status,
      organizerId: events.userId,
      organizerName: users.name,
      organizerEmail: users.email,
      brandName: organizerProfiles.brandName,
    })
    .from(events)
    .innerJoin(users, eq(events.userId, users.id))
    .leftJoin(organizerProfiles, eq(organizerProfiles.userId, users.id))
    .where(isNull(events.deletedAt))
    .orderBy(desc(events.endDatetime));

  // 2. Ambil seluruh order yang sudah lunas
  const paidOrders = await db
    .select({
      id: orders.id,
      eventId: orders.eventId,
      totalAmount: orders.totalAmount,
      escrowStatus: orders.escrowStatus,
    })
    .from(orders)
    .where(eq(orders.paymentStatus, "paid"));

  // 3. Ambil seluruh riwayat pengajuan withdraw
  const withdrawalRows = await db
    .select({
      id: withdrawals.id,
      withdrawalCode: withdrawals.withdrawalCode,
      userId: withdrawals.userId,
      organizerName: users.name,
      organizerEmail: users.email,
      brandName: organizerProfiles.brandName,
      amount: withdrawals.amount,
      bankName: withdrawals.bankName,
      accountNumber: withdrawals.accountNumber,
      accountHolderName: withdrawals.accountHolderName,
      status: withdrawals.status,
      adminNote: withdrawals.adminNote,
      transferProofUrl: withdrawals.transferProofUrl,
      processedAt: withdrawals.processedAt,
      createdAt: withdrawals.createdAt,
    })
    .from(withdrawals)
    .innerJoin(users, eq(withdrawals.userId, users.id))
    .leftJoin(organizerProfiles, eq(organizerProfiles.userId, users.id))
    .orderBy(desc(withdrawals.createdAt));

  // Agregasi KPI global platform
  const totalGmv = paidOrders.reduce(
    (sum, o) => sum + Number(o.totalAmount || 0),
    0,
  );
  const totalEscrowHeld = paidOrders
    .filter((o) => o.escrowStatus === "held")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const totalEscrowReleased = paidOrders
    .filter((o) => o.escrowStatus === "released")
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const pendingWithdrawals = withdrawalRows.filter(
    (w) => w.status === "pending",
  );
  const totalPendingWithdrawalAmount = pendingWithdrawals.reduce(
    (sum, w) => sum + Number(w.amount || 0),
    0,
  );

  const eventEscrowList = eventRows.map((ev) => {
    const evOrders = paidOrders.filter((o) => o.eventId === ev.id);
    const heldAmount = evOrders
      .filter((o) => o.escrowStatus === "held")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const releasedAmount = evOrders
      .filter((o) => o.escrowStatus === "released")
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    return {
      ...ev,
      organizerDisplay: ev.brandName || ev.organizerName,
      paidOrdersCount: evOrders.length,
      heldAmount,
      releasedAmount,
    };
  });

  return {
    summary: {
      totalGmv,
      totalEscrowHeld,
      totalEscrowReleased,
      pendingWithdrawalsCount: pendingWithdrawals.length,
      totalPendingWithdrawalAmount,
    },
    events: eventEscrowList,
    withdrawals: withdrawalRows.map((w) => ({
      ...w,
      organizerDisplay: w.brandName || w.organizerName,
    })),
  };
});
