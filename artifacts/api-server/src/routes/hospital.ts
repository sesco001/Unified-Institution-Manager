import { Router, type IRouter } from "express";
import { eq, and, ilike, count } from "drizzle-orm";
import { db, patientsTable, doctorsTable, appointmentsTable, medicalRecordsTable, activityLogTable, usersTable } from "@workspace/db";
import { RegisterPatientBody, CreateDoctorBody, CreateAppointmentBody, UpdateAppointmentBody, CreateMedicalRecordBody } from "@workspace/api-zod";
import { requireAuth, requireInstitutionAccess } from "../lib/auth-middleware";

const router: IRouter = Router();

router.use("/hospitals/:institutionId", requireAuth, requireInstitutionAccess);

function generatePatientNumber(): string {
  return "P" + Date.now().toString().slice(-8);
}

function generateEmployeeId(): string {
  return "DR" + Date.now().toString().slice(-6);
}

// ---- PATIENTS ----
router.get("/hospitals/:institutionId/patients", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { search, status } = req.query as Record<string, string>;
  const conditions = [eq(patientsTable.institutionId, institutionId)];
  if (status) conditions.push(eq(patientsTable.status, status));

  const patients = await db.select().from(patientsTable).where(and(...conditions));

  const filtered = search
    ? patients.filter(p => p.fullName.toLowerCase().includes(search.toLowerCase()) || p.patientNumber.includes(search))
    : patients;

  res.json(filtered.map(p => ({ ...p, registeredAt: p.registeredAt.toISOString() })));
});

router.post("/hospitals/:institutionId/patients", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const patientNumber = generatePatientNumber();
  const [patient] = await db.insert(patientsTable).values({ ...parsed.data, institutionId, patientNumber }).returning();

  await db.insert(activityLogTable).values({ type: "patient_registered", description: `Patient "${patient.fullName}" registered (${patient.patientNumber})`, institutionId });
  res.status(201).json({ ...patient, registeredAt: patient.registeredAt.toISOString() });
});

router.get("/hospitals/:institutionId/patients/:patientId", async (req, res): Promise<void> => {
  const patientId = parseInt(Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId, 10);
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.id, patientId));
  if (!patient) { res.status(404).json({ error: "Patient not found" }); return; }
  res.json({ ...patient, registeredAt: patient.registeredAt.toISOString() });
});

router.put("/hospitals/:institutionId/patients/:patientId", async (req, res): Promise<void> => {
  const patientId = parseInt(Array.isArray(req.params.patientId) ? req.params.patientId[0] : req.params.patientId, 10);
  const parsed = CreatePatientBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [patient] = await db.update(patientsTable).set({ ...parsed.data, updatedAt: new Date() }).where(eq(patientsTable.id, patientId)).returning();
  if (!patient) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...patient, registeredAt: patient.registeredAt.toISOString() });
});

// ---- DOCTORS ----
router.get("/hospitals/:institutionId/doctors", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { specialization } = req.query as Record<string, string>;
  const conditions = [eq(doctorsTable.institutionId, institutionId)];
  if (specialization) conditions.push(ilike(doctorsTable.specialization, `%${specialization}%`));

  const doctors = await db.select().from(doctorsTable).where(and(...conditions));
  res.json(doctors.map(d => ({ ...d, createdAt: d.createdAt.toISOString() })));
});

router.post("/hospitals/:institutionId/doctors", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreateDoctorBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const employeeId = parsed.data.employeeId || generateEmployeeId();
  const [doctor] = await db.insert(doctorsTable).values({ ...parsed.data, employeeId, institutionId }).returning();
  res.status(201).json({ ...doctor, createdAt: doctor.createdAt.toISOString() });
});

// ---- APPOINTMENTS ----
router.get("/hospitals/:institutionId/appointments", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { doctorId, patientId, status, date } = req.query as Record<string, string>;
  const conditions = [eq(appointmentsTable.institutionId, institutionId)];
  if (doctorId) conditions.push(eq(appointmentsTable.doctorId, parseInt(doctorId, 10)));
  if (patientId) conditions.push(eq(appointmentsTable.patientId, parseInt(patientId, 10)));
  if (status) conditions.push(eq(appointmentsTable.status, status));
  if (date) conditions.push(eq(appointmentsTable.appointmentDate, date));

  const appointments = await db.select({
    apt: appointmentsTable, patientName: patientsTable.fullName,
    patientNumber: patientsTable.patientNumber, doctorName: doctorsTable.fullName,
    specialization: doctorsTable.specialization,
  }).from(appointmentsTable)
    .leftJoin(patientsTable, eq(appointmentsTable.patientId, patientsTable.id))
    .leftJoin(doctorsTable, eq(appointmentsTable.doctorId, doctorsTable.id))
    .where(and(...conditions));

  res.json(appointments.map(({ apt, patientName, patientNumber, doctorName, specialization }) => ({
    ...apt, patientName, patientNumber, doctorName, specialization, createdAt: apt.createdAt.toISOString(),
  })));
});

router.post("/hospitals/:institutionId/appointments", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreateAppointmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [apt] = await db.insert(appointmentsTable).values({ ...parsed.data, institutionId }).returning();

  await db.insert(activityLogTable).values({ type: "appointment_booked", description: `New appointment booked for ${apt.appointmentDate}`, institutionId });
  res.status(201).json({ ...apt, createdAt: apt.createdAt.toISOString() });
});

router.put("/hospitals/:institutionId/appointments/:appointmentId", async (req, res): Promise<void> => {
  const appointmentId = parseInt(Array.isArray(req.params.appointmentId) ? req.params.appointmentId[0] : req.params.appointmentId, 10);
  const parsed = UpdateAppointmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [apt] = await db.update(appointmentsTable).set({ ...parsed.data, updatedAt: new Date() }).where(eq(appointmentsTable.id, appointmentId)).returning();
  if (!apt) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...apt, createdAt: apt.createdAt.toISOString() });
});

// ---- MEDICAL RECORDS ----
router.get("/hospitals/:institutionId/records", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { patientId, doctorId } = req.query as Record<string, string>;
  const conditions = [eq(medicalRecordsTable.institutionId, institutionId)];
  if (patientId) conditions.push(eq(medicalRecordsTable.patientId, parseInt(patientId, 10)));
  if (doctorId) conditions.push(eq(medicalRecordsTable.doctorId, parseInt(doctorId, 10)));

  const records = await db.select({
    rec: medicalRecordsTable, patientName: patientsTable.fullName, doctorName: doctorsTable.fullName,
  }).from(medicalRecordsTable)
    .leftJoin(patientsTable, eq(medicalRecordsTable.patientId, patientsTable.id))
    .leftJoin(doctorsTable, eq(medicalRecordsTable.doctorId, doctorsTable.id))
    .where(and(...conditions));

  res.json(records.map(({ rec, patientName, doctorName }) => ({ ...rec, patientName, doctorName, createdAt: rec.createdAt.toISOString() })));
});

router.post("/hospitals/:institutionId/records", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreateMedicalRecordBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [record] = await db.insert(medicalRecordsTable).values({ ...parsed.data, institutionId }).returning();
  res.status(201).json({ ...record, createdAt: record.createdAt.toISOString() });
});

router.get("/hospitals/:institutionId/records/:recordId", async (req, res): Promise<void> => {
  const recordId = parseInt(Array.isArray(req.params.recordId) ? req.params.recordId[0] : req.params.recordId, 10);

  const [row] = await db.select({ rec: medicalRecordsTable, patientName: patientsTable.fullName, doctorName: doctorsTable.fullName })
    .from(medicalRecordsTable)
    .leftJoin(patientsTable, eq(medicalRecordsTable.patientId, patientsTable.id))
    .leftJoin(doctorsTable, eq(medicalRecordsTable.doctorId, doctorsTable.id))
    .where(eq(medicalRecordsTable.id, recordId));

  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...row.rec, patientName: row.patientName, doctorName: row.doctorName, createdAt: row.rec.createdAt.toISOString() });
});

// ---- HOSPITAL STATS ----
router.get("/hospitals/:institutionId/stats", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const today = new Date().toISOString().split("T")[0];

  const [patCount] = await db.select({ count: count() }).from(patientsTable).where(eq(patientsTable.institutionId, institutionId));
  const [inpCount] = await db.select({ count: count() }).from(patientsTable).where(and(eq(patientsTable.institutionId, institutionId), eq(patientsTable.status, "inpatient")));
  const [outCount] = await db.select({ count: count() }).from(patientsTable).where(and(eq(patientsTable.institutionId, institutionId), eq(patientsTable.status, "outpatient")));
  const [docCount] = await db.select({ count: count() }).from(doctorsTable).where(eq(doctorsTable.institutionId, institutionId));
  const [todayApt] = await db.select({ count: count() }).from(appointmentsTable).where(and(eq(appointmentsTable.institutionId, institutionId), eq(appointmentsTable.appointmentDate, today)));
  const [pendingApt] = await db.select({ count: count() }).from(appointmentsTable).where(and(eq(appointmentsTable.institutionId, institutionId), eq(appointmentsTable.status, "scheduled")));
  const [completedToday] = await db.select({ count: count() }).from(appointmentsTable).where(and(eq(appointmentsTable.institutionId, institutionId), eq(appointmentsTable.appointmentDate, today), eq(appointmentsTable.status, "completed")));

  res.json({
    totalPatients: Number(patCount.count),
    inpatients: Number(inpCount.count),
    outpatients: Number(outCount.count),
    totalDoctors: Number(docCount.count),
    todayAppointments: Number(todayApt.count),
    pendingAppointments: Number(pendingApt.count),
    completedToday: Number(completedToday.count),
  });
});

export default router;
