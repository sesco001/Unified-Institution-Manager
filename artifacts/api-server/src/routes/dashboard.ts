import { Router, type IRouter } from "express";
import { eq, count, desc } from "drizzle-orm";
import { db, institutionsTable, usersTable, activityLogTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/overview", async (_req, res): Promise<void> => {
  const [totalInst] = await db.select({ count: count() }).from(institutionsTable);
  const [schoolCount] = await db.select({ count: count() }).from(institutionsTable).where(eq(institutionsTable.type, "school"));
  const [hospitalCount] = await db.select({ count: count() }).from(institutionsTable).where(eq(institutionsTable.type, "hospital"));
  const [otherCount] = await db.select({ count: count() }).from(institutionsTable).where(eq(institutionsTable.type, "other"));
  const [userCount] = await db.select({ count: count() }).from(usersTable);

  const recentInstitutions = await db.select().from(institutionsTable).orderBy(desc(institutionsTable.createdAt)).limit(5);

  res.json({
    totalInstitutions: Number(totalInst.count),
    schoolCount: Number(schoolCount.count),
    hospitalCount: Number(hospitalCount.count),
    otherCount: Number(otherCount.count),
    totalUsers: Number(userCount.count),
    recentInstitutions: recentInstitutions.map(i => ({ ...i, createdAt: i.createdAt.toISOString() })),
  });
});

router.get("/dashboard/recent-activity", async (req, res): Promise<void> => {
  const { institutionId, limit } = req.query as Record<string, string>;
  const lim = Math.min(parseInt(limit ?? "20", 10), 50);

  const q = db.select({
    log: activityLogTable,
    institutionName: institutionsTable.name,
    institutionType: institutionsTable.type,
    actorName: usersTable.fullName,
  }).from(activityLogTable)
    .leftJoin(institutionsTable, eq(activityLogTable.institutionId, institutionsTable.id))
    .leftJoin(usersTable, eq(activityLogTable.actorId, usersTable.id))
    .orderBy(desc(activityLogTable.createdAt))
    .limit(lim);

  const records = await q;

  res.json(records.map(({ log, institutionName, institutionType, actorName }) => ({
    id: log.id, type: log.type, description: log.description,
    institutionName: institutionName ?? "", institutionType: institutionType ?? "",
    actorName: actorName ?? "System", createdAt: log.createdAt.toISOString(),
  })));
});

export default router;
