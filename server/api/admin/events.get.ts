import { desc, eq, isNull } from "drizzle-orm";
import { events, organizerProfiles, users } from "../../database/schema";

export default defineEventHandler(async () => {
  const rows = await db
    .select({
      id: events.id,
      title: events.title,
      slug: events.slug,
      bannerUrl: events.bannerUrl,
      category: events.category,
      startDatetime: events.startDatetime,
      endDatetime: events.endDatetime,
      locationType: events.locationType,
      venueName: events.venueName,
      city: events.city,
      status: events.status,
      organizerName: users.name,
      brandName: organizerProfiles.brandName,
    })
    .from(events)
    .innerJoin(users, eq(events.userId, users.id))
    .leftJoin(organizerProfiles, eq(organizerProfiles.userId, users.id))
    .where(isNull(events.deletedAt))
    .orderBy(desc(events.createdAt));

  const list = rows.map((ev) => ({
    ...ev,
    organizerDisplay: ev.brandName || ev.organizerName,
  }));

  const counts = {
    all: list.length,
    published: list.filter((e) => e.status === "published").length,
    draft: list.filter((e) => e.status === "draft").length,
    completed: list.filter((e) => e.status === "completed").length,
    cancelled: list.filter((e) => e.status === "cancelled").length,
  };

  return {
    counts,
    events: list,
  };
});
