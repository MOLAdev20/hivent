import { and, eq, isNull } from "drizzle-orm";
import { events } from "../../../../database/schema";

export default defineEventHandler(async (event) => {
  const organizerId = event.context.user?.id ?? 1;
  const eventId = Number(getRouterParam(event, "id"));
  const body = await readBody<{ status: "draft" | "published" | "cancelled" }>(
    event,
  );

  const allowedStatuses = ["draft", "published", "cancelled"] as const;
  if (!eventId || !allowedStatuses.includes(body.status)) {
    throw createError({
      statusCode: 400,
      statusMessage: "Permintaan tidak valid.",
    });
  }

  await db
    .update(events)
    .set({ status: body.status })
    .where(
      and(
        eq(events.id, eventId),
        eq(events.userId, organizerId),
        isNull(events.deletedAt),
      ),
    );

  return { success: true, status: body.status };
});
