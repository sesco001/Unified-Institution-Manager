import { Router, type IRouter } from "express";
import { eq, ilike, and, count, sql } from "drizzle-orm";
import { db, institutionsTable, usersTable, studentsTable, patientsTable, doctorsTable, activityLogTable } from "@workspace/db";
import { CreateInstitutionBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/institutions", async (req, res): Promise<void> => {
  const { type, search } = req.query as Record<string, string>;
  const conditions = [];

  if (type) conditions.push(eq(institutionsTable.type, type));
  if (search) conditions.push(ilike(institutionsTable.name, `%${search}%`));

  const institutions = conditions.length > 0
    ? await db.select().from(institutionsTable).where(and(...conditions)).orderBy(institutionsTable.createdAt)
    : await db.select().from(institutionsTable).orderBy(institutionsTable.createdAt);

  res.json(institutions.map(i => ({
    ...i,
    createdAt: i.createdAt.toISOString(),
  })));
});

router.post("/institutions", async (req, res): Promise<void> => {
  const parsed = CreateInstitutionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const [institution] = await db.insert(institutionsTable).values(parsed.data).returning();

  await db.insert(activityLogTable).values({
    type: "institution_created",
    description: `New ${institution.type} "${institution.name}" created`,
    institutionId: institution.id,
  });

  res.status(201).json({ ...institution, createdAt: institution.createdAt.toISOString() });
});

router.get("/institutions/:institutionId", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const [institution] = await db.select().from(institutionsTable).where(eq(institutionsTable.id, id));

  if (!institution) {
    res.status(404).json({ error: "Not found", message: "Institution not found" });
    return;
  }

  res.json({ ...institution, createdAt: institution.createdAt.toISOString() });
});

router.put("/institutions/:institutionId", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreateInstitutionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const [institution] = await db.update(institutionsTable).set({ ...parsed.data, updatedAt: new Date() }).where(eq(institutionsTable.id, id)).returning();

  if (!institution) {
    res.status(404).json({ error: "Not found", message: "Institution not found" });
    return;
  }

  res.json({ ...institution, createdAt: institution.createdAt.toISOString() });
});

router.delete("/institutions/:institutionId", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  await db.delete(institutionsTable).where(eq(institutionsTable.id, id));
  res.json({ success: true, message: "Institution deleted" });
});

router.get("/institutions/:institutionId/stats", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const [institution] = await db.select().from(institutionsTable).where(eq(institutionsTable.id, id));

  if (!institution) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const [userCount] = await db.select({ count: count() }).from(usersTable).where(eq(usersTable.institutionId, id));
  const [activeUserCount] = await db.select({ count: count() }).from(usersTable).where(and(eq(usersTable.institutionId, id), eq(usersTable.isActive, true)));

  const moduleStats: Record<string, unknown> = {};

  if (institution.type === "school") {
    const [stuCount] = await db.select({ count: count() }).from(studentsTable).where(eq(studentsTable.institutionId, id));
    moduleStats.students = stuCount.count;
  } else if (institution.type === "hospital") {
    const [patCount] = await db.select({ count: count() }).from(patientsTable).where(eq(patientsTable.institutionId, id));
    const [docCount] = await db.select({ count: count() }).from(doctorsTable).where(eq(doctorsTable.institutionId, id));
    moduleStats.patients = patCount.count;
    moduleStats.doctors = docCount.count;
  }

  res.json({
    totalUsers: userCount.count,
    activeUsers: activeUserCount.count,
    type: institution.type,
    moduleStats,
  });
});

export default router;
