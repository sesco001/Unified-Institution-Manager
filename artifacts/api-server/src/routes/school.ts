import { Router, type IRouter } from "express";
import { eq, and, sql, count, avg } from "drizzle-orm";
import {
  db, schoolClassesTable, subjectsTable, studentsTable,
  attendanceTable, examsTable, marksTable, reportCardsTable,
  announcementsTable, usersTable, activityLogTable
} from "@workspace/db";
import {
  CreateClassBody, CreateSubjectBody, CreateStudentBody,
  MarkAttendanceBody, CreateExamBody, UploadMarksBody,
  CreateAnnouncementBody, GenerateReportCardsBody
} from "@workspace/api-zod";
import { requireAuth, requireInstitutionAccess, requireAdminOrAbove, requireTeacherOrAbove, getSessionUser } from "../lib/auth-middleware";

const router: IRouter = Router();

router.use("/schools/:institutionId", requireAuth, requireInstitutionAccess);

// ---- CLASSES ----
router.get("/schools/:institutionId/classes", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);

  const classes = await db.select().from(schoolClassesTable).where(eq(schoolClassesTable.institutionId, institutionId));

  const result = await Promise.all(classes.map(async (c) => {
    const [stuCount] = await db.select({ count: count() }).from(studentsTable).where(and(eq(studentsTable.classId, c.id), eq(studentsTable.isActive, true)));
    let teacherName: string | null = null;
    if (c.teacherId) {
      const [teacher] = await db.select().from(usersTable).where(eq(usersTable.id, c.teacherId));
      teacherName = teacher?.fullName ?? null;
    }
    return {
      ...c, createdAt: c.createdAt.toISOString(), studentCount: Number(stuCount.count), teacherName,
    };
  }));

  res.json(result);
});

router.post("/schools/:institutionId/classes", requireAdminOrAbove, async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreateClassBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [cls] = await db.insert(schoolClassesTable).values({ ...parsed.data, institutionId }).returning();
  res.status(201).json({ ...cls, createdAt: cls.createdAt.toISOString(), studentCount: 0 });
});

router.put("/schools/:institutionId/classes/:classId", async (req, res): Promise<void> => {
  const classId = parseInt(Array.isArray(req.params.classId) ? req.params.classId[0] : req.params.classId, 10);
  const parsed = CreateClassBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [cls] = await db.update(schoolClassesTable).set({ ...parsed.data, updatedAt: new Date() }).where(eq(schoolClassesTable.id, classId)).returning();
  if (!cls) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...cls, createdAt: cls.createdAt.toISOString() });
});

router.delete("/schools/:institutionId/classes/:classId", requireAdminOrAbove, async (req, res): Promise<void> => {
  const classId = parseInt(Array.isArray(req.params.classId) ? req.params.classId[0] : req.params.classId, 10);
  await db.delete(schoolClassesTable).where(eq(schoolClassesTable.id, classId));
  res.json({ success: true, message: "Class deleted" });
});

// ---- SUBJECTS ----
router.get("/schools/:institutionId/subjects", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { classId } = req.query as Record<string, string>;
  const session = getSessionUser(req);
  const conditions = [eq(subjectsTable.institutionId, institutionId)];
  if (classId) conditions.push(eq(subjectsTable.classId, parseInt(classId, 10)));
  if (session.role === "teacher" && session.userId) {
    conditions.push(eq(subjectsTable.teacherId, session.userId));
  }

  const subjects = await db.select().from(subjectsTable).where(and(...conditions));

  const result = await Promise.all(subjects.map(async (s) => {
    let teacherName: string | null = null;
    if (s.teacherId) {
      const [teacher] = await db.select().from(usersTable).where(eq(usersTable.id, s.teacherId));
      teacherName = teacher?.fullName ?? null;
    }
    return { ...s, teacherName };
  }));

  res.json(result);
});

router.post("/schools/:institutionId/subjects", requireAdminOrAbove, async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreateSubjectBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [subject] = await db.insert(subjectsTable).values({ ...parsed.data, institutionId }).returning();
  res.status(201).json(subject);
});

// ---- STUDENTS ----
router.get("/schools/:institutionId/students", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { classId, search } = req.query as Record<string, string>;
  const conditions = [eq(studentsTable.institutionId, institutionId)];
  if (classId) conditions.push(eq(studentsTable.classId, parseInt(classId, 10)));

  const students = await db.select({
    student: studentsTable, className: schoolClassesTable.name,
  }).from(studentsTable)
    .leftJoin(schoolClassesTable, eq(studentsTable.classId, schoolClassesTable.id))
    .where(and(...conditions));

  const filtered = search
    ? students.filter(s => s.student.fullName.toLowerCase().includes(search.toLowerCase()) || s.student.admissionNumber.includes(search))
    : students;

  res.json(filtered.map(({ student, className }) => ({
    ...student, className, enrolledAt: student.enrolledAt.toISOString(),
  })));
});

router.post("/schools/:institutionId/students", requireTeacherOrAbove, async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [student] = await db.insert(studentsTable).values({ ...parsed.data, institutionId }).returning();
  await db.insert(activityLogTable).values({ type: "student_enrolled", description: `Student "${student.fullName}" enrolled with admission no. ${student.admissionNumber}`, institutionId });
  res.status(201).json({ ...student, enrolledAt: student.enrolledAt.toISOString() });
});

router.get("/schools/:institutionId/students/by-admission/:admissionNumber", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const admissionNumber = Array.isArray(req.params.admissionNumber) ? req.params.admissionNumber[0] : req.params.admissionNumber;

  const [row] = await db.select({ student: studentsTable, className: schoolClassesTable.name })
    .from(studentsTable)
    .leftJoin(schoolClassesTable, eq(studentsTable.classId, schoolClassesTable.id))
    .where(and(eq(studentsTable.institutionId, institutionId), eq(studentsTable.admissionNumber, admissionNumber)));

  if (!row) { res.status(404).json({ error: "Student not found" }); return; }
  res.json({ ...row.student, className: row.className, enrolledAt: row.student.enrolledAt.toISOString() });
});

router.get("/schools/:institutionId/students/:studentId", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId, 10);

  const [row] = await db.select({ student: studentsTable, className: schoolClassesTable.name })
    .from(studentsTable)
    .leftJoin(schoolClassesTable, eq(studentsTable.classId, schoolClassesTable.id))
    .where(eq(studentsTable.id, studentId));

  if (!row) { res.status(404).json({ error: "Student not found" }); return; }
  res.json({ ...row.student, className: row.className, enrolledAt: row.student.enrolledAt.toISOString() });
});

router.put("/schools/:institutionId/students/:studentId", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId, 10);
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [student] = await db.update(studentsTable).set({ ...parsed.data, updatedAt: new Date() }).where(eq(studentsTable.id, studentId)).returning();
  if (!student) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...student, enrolledAt: student.enrolledAt.toISOString() });
});

router.delete("/schools/:institutionId/students/:studentId", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId, 10);
  await db.delete(studentsTable).where(eq(studentsTable.id, studentId));
  res.json({ success: true, message: "Student deleted" });
});

// ---- ATTENDANCE ----
router.get("/schools/:institutionId/attendance", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { classId, date, studentId } = req.query as Record<string, string>;
  const conditions = [eq(attendanceTable.institutionId, institutionId)];
  if (classId) conditions.push(eq(attendanceTable.classId, parseInt(classId, 10)));
  if (date) conditions.push(eq(attendanceTable.date, date));
  if (studentId) conditions.push(eq(attendanceTable.studentId, parseInt(studentId, 10)));

  const records = await db.select({
    att: attendanceTable,
    studentName: studentsTable.fullName,
    admissionNumber: studentsTable.admissionNumber,
    className: schoolClassesTable.name,
  }).from(attendanceTable)
    .leftJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id))
    .leftJoin(schoolClassesTable, eq(attendanceTable.classId, schoolClassesTable.id))
    .where(and(...conditions));

  res.json(records.map(({ att, studentName, admissionNumber, className }) => ({
    ...att, studentName, admissionNumber, className,
  })));
});

router.post("/schools/:institutionId/attendance", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = MarkAttendanceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const session = req.session as Record<string, unknown>;
  const markedBy = (session.userId as number) ?? null;

  await db.delete(attendanceTable).where(and(eq(attendanceTable.classId, parsed.data.classId), eq(attendanceTable.date, parsed.data.date), eq(attendanceTable.institutionId, institutionId)));

  for (const record of parsed.data.records) {
    await db.insert(attendanceTable).values({
      studentId: record.studentId, classId: parsed.data.classId,
      date: parsed.data.date, status: record.status,
      remarks: record.remarks ?? null, institutionId, markedBy,
    });
  }

  res.status(201).json({ success: true, message: "Attendance marked" });
});

router.get("/schools/:institutionId/attendance/summary", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { classId, month } = req.query as Record<string, string>;
  const conditions = [eq(attendanceTable.institutionId, institutionId)];
  if (classId) conditions.push(eq(attendanceTable.classId, parseInt(classId, 10)));
  if (month) conditions.push(sql`${attendanceTable.date} LIKE ${month + '%'}`);

  const records = await db.select({
    att: attendanceTable, studentName: studentsTable.fullName, admissionNumber: studentsTable.admissionNumber,
  }).from(attendanceTable)
    .leftJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id))
    .where(and(...conditions));

  const totalDays = new Set(records.map(r => r.att.date)).size;
  const presentCount = records.filter(r => r.att.status === "present").length;
  const absentCount = records.filter(r => r.att.status === "absent").length;
  const lateCount = records.filter(r => r.att.status === "late").length;

  const studentMap = new Map<number, { studentName: string; admissionNumber: string; present: number; absent: number; late: number }>();
  for (const r of records) {
    if (!studentMap.has(r.att.studentId)) {
      studentMap.set(r.att.studentId, { studentName: r.studentName ?? "", admissionNumber: r.admissionNumber ?? "", present: 0, absent: 0, late: 0 });
    }
    const s = studentMap.get(r.att.studentId)!;
    if (r.att.status === "present") s.present++;
    else if (r.att.status === "absent") s.absent++;
    else if (r.att.status === "late") s.late++;
  }

  const byStudent = Array.from(studentMap.entries()).map(([studentId, s]) => ({
    studentId, ...s, percentage: totalDays > 0 ? Math.round((s.present / totalDays) * 100) : 0,
  }));

  res.json({ totalDays, presentCount, absentCount, lateCount, byStudent });
});

// ---- EXAMS ----
router.get("/schools/:institutionId/exams", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { classId, term } = req.query as Record<string, string>;
  const conditions = [eq(examsTable.institutionId, institutionId)];
  if (classId) conditions.push(eq(examsTable.classId, parseInt(classId, 10)));
  if (term) conditions.push(eq(examsTable.term, term));

  const exams = await db.select({ exam: examsTable, className: schoolClassesTable.name })
    .from(examsTable)
    .leftJoin(schoolClassesTable, eq(examsTable.classId, schoolClassesTable.id))
    .where(and(...conditions));

  res.json(exams.map(({ exam, className }) => ({ ...exam, className, createdAt: exam.createdAt.toISOString() })));
});

router.post("/schools/:institutionId/exams", requireAdminOrAbove, async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreateExamBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [exam] = await db.insert(examsTable).values({ ...parsed.data, institutionId }).returning();
  res.status(201).json({ ...exam, createdAt: exam.createdAt.toISOString() });
});

router.get("/schools/:institutionId/exams/:examId/card", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const examId = parseInt(Array.isArray(req.params.examId) ? req.params.examId[0] : req.params.examId, 10);
  const studentId = parseInt((req.query as Record<string, string>).studentId, 10);

  const [examRow] = await db.select({ exam: examsTable, className: schoolClassesTable.name })
    .from(examsTable).leftJoin(schoolClassesTable, eq(examsTable.classId, schoolClassesTable.id)).where(eq(examsTable.id, examId));
  const [stuRow] = await db.select({ student: studentsTable, className: schoolClassesTable.name })
    .from(studentsTable).leftJoin(schoolClassesTable, eq(studentsTable.classId, schoolClassesTable.id)).where(eq(studentsTable.id, studentId));

  if (!examRow || !stuRow) { res.status(404).json({ error: "Not found" }); return; }

  const subjects = await db.select().from(subjectsTable).where(and(eq(subjectsTable.institutionId, institutionId), eq(subjectsTable.classId, examRow.exam.classId ?? 0)));

  res.json({
    student: { ...stuRow.student, className: stuRow.className, enrolledAt: stuRow.student.enrolledAt.toISOString() },
    exam: { ...examRow.exam, className: examRow.className, createdAt: examRow.exam.createdAt.toISOString() },
    institution: { id: institutionId, name: "", type: "school", code: "", isActive: true, createdAt: new Date().toISOString() },
    subjects: subjects.map(s => ({ subjectName: s.name, subjectCode: s.code ?? "" })),
  });
});

// ---- MARKS ----
router.get("/schools/:institutionId/marks", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { examId, subjectId, studentId } = req.query as Record<string, string>;
  const conditions = [eq(marksTable.institutionId, institutionId)];
  if (examId) conditions.push(eq(marksTable.examId, parseInt(examId, 10)));
  if (subjectId) conditions.push(eq(marksTable.subjectId, parseInt(subjectId, 10)));
  if (studentId) conditions.push(eq(marksTable.studentId, parseInt(studentId, 10)));

  const marks = await db.select({
    mark: marksTable, studentName: studentsTable.fullName,
    admissionNumber: studentsTable.admissionNumber, subjectName: subjectsTable.name,
  }).from(marksTable)
    .leftJoin(studentsTable, eq(marksTable.studentId, studentsTable.id))
    .leftJoin(subjectsTable, eq(marksTable.subjectId, subjectsTable.id))
    .where(and(...conditions));

  res.json(marks.map(({ mark, studentName, admissionNumber, subjectName }) => ({
    ...mark, studentName, admissionNumber, subjectName,
  })));
});

router.post("/schools/:institutionId/marks", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = UploadMarksBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const session = req.session as Record<string, unknown>;
  const uploadedBy = (session.userId as number) ?? null;

  const subject = await db.select().from(subjectsTable).where(eq(subjectsTable.id, parsed.data.subjectId));
  const maxMarks = subject[0]?.maxMarks ?? 100;

  for (const m of parsed.data.marks) {
    const pct = (m.marksObtained / maxMarks) * 100;
    const grade = pct >= 80 ? "A" : pct >= 70 ? "B" : pct >= 60 ? "C" : pct >= 50 ? "D" : "E";

    await db.delete(marksTable).where(and(eq(marksTable.studentId, m.studentId), eq(marksTable.subjectId, parsed.data.subjectId), eq(marksTable.examId, parsed.data.examId)));
    await db.insert(marksTable).values({
      studentId: m.studentId, subjectId: parsed.data.subjectId, examId: parsed.data.examId,
      institutionId, marksObtained: m.marksObtained, maxMarks, grade,
      remarks: m.remarks ?? null, uploadedBy,
    });
  }

  res.status(201).json({ success: true, message: "Marks uploaded" });
});

// ---- REPORT CARDS ----
router.get("/schools/:institutionId/report-cards", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { examId, studentId } = req.query as Record<string, string>;
  const conditions = [eq(reportCardsTable.institutionId, institutionId)];
  if (examId) conditions.push(eq(reportCardsTable.examId, parseInt(examId, 10)));
  if (studentId) conditions.push(eq(reportCardsTable.studentId, parseInt(studentId, 10)));

  const cards = await db.select({
    card: reportCardsTable, studentName: studentsTable.fullName,
    admissionNumber: studentsTable.admissionNumber, examName: examsTable.name,
    term: examsTable.term, year: examsTable.year, className: schoolClassesTable.name,
  }).from(reportCardsTable)
    .leftJoin(studentsTable, eq(reportCardsTable.studentId, studentsTable.id))
    .leftJoin(examsTable, eq(reportCardsTable.examId, examsTable.id))
    .leftJoin(schoolClassesTable, eq(studentsTable.classId, schoolClassesTable.id))
    .where(and(...conditions));

  res.json(cards.map(({ card, studentName, admissionNumber, examName, term, year, className }) => ({
    ...card, studentName, admissionNumber, examName, term, year, className, subjectResults: [],
    generatedAt: card.generatedAt.toISOString(),
  })));
});

router.get("/schools/:institutionId/report-cards/:studentId/:examId", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId, 10);
  const examId = parseInt(Array.isArray(req.params.examId) ? req.params.examId[0] : req.params.examId, 10);

  const [cardRow] = await db.select({
    card: reportCardsTable, studentName: studentsTable.fullName,
    admissionNumber: studentsTable.admissionNumber, examName: examsTable.name,
    term: examsTable.term, year: examsTable.year, className: schoolClassesTable.name,
  }).from(reportCardsTable)
    .leftJoin(studentsTable, eq(reportCardsTable.studentId, studentsTable.id))
    .leftJoin(examsTable, eq(reportCardsTable.examId, examsTable.id))
    .leftJoin(schoolClassesTable, eq(studentsTable.classId, schoolClassesTable.id))
    .where(and(eq(reportCardsTable.studentId, studentId), eq(reportCardsTable.examId, examId)));

  if (!cardRow) { res.status(404).json({ error: "Report card not found" }); return; }

  const markRows = await db.select({ mark: marksTable, subjectName: subjectsTable.name })
    .from(marksTable).leftJoin(subjectsTable, eq(marksTable.subjectId, subjectsTable.id))
    .where(and(eq(marksTable.studentId, studentId), eq(marksTable.examId, examId)));

  res.json({
    ...cardRow.card, studentName: cardRow.studentName, admissionNumber: cardRow.admissionNumber,
    examName: cardRow.examName, term: cardRow.term, year: cardRow.year, className: cardRow.className,
    subjectResults: markRows.map(({ mark, subjectName }) => ({
      subjectName: subjectName ?? "", marksObtained: mark.marksObtained, maxMarks: mark.maxMarks,
      grade: mark.grade ?? "", remarks: mark.remarks ?? "",
    })),
    generatedAt: cardRow.card.generatedAt.toISOString(),
  });
});

router.post("/schools/:institutionId/report-cards/generate", requireAdminOrAbove, async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = GenerateReportCardsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { examId } = parsed.data;

  const allMarks = await db.select({ mark: marksTable })
    .from(marksTable).where(and(eq(marksTable.examId, examId), eq(marksTable.institutionId, institutionId)));

  const studentIds = [...new Set(allMarks.map(m => m.mark.studentId))];
  const classSize = studentIds.length;

  const studentTotals: { studentId: number; total: number; maxTotal: number }[] = [];

  for (const studentId of studentIds) {
    const sMarks = allMarks.filter(m => m.mark.studentId === studentId);
    const total = sMarks.reduce((acc, m) => acc + m.mark.marksObtained, 0);
    const maxTotal = sMarks.reduce((acc, m) => acc + m.mark.maxMarks, 0);
    studentTotals.push({ studentId, total, maxTotal });
  }

  studentTotals.sort((a, b) => b.total - a.total);

  for (let i = 0; i < studentTotals.length; i++) {
    const { studentId, total, maxTotal } = studentTotals[i];
    const mean = maxTotal > 0 ? total / maxTotal * 100 : 0;
    const grade = mean >= 80 ? "A" : mean >= 70 ? "B" : mean >= 60 ? "C" : mean >= 50 ? "D" : "E";
    const position = i + 1;

    await db.delete(reportCardsTable).where(and(eq(reportCardsTable.studentId, studentId), eq(reportCardsTable.examId, examId)));
    await db.insert(reportCardsTable).values({
      studentId, examId, institutionId, totalMarks: total, maxTotalMarks: maxTotal,
      mean: parseFloat(mean.toFixed(2)), grade, position, classSize,
      teacherComment: mean >= 70 ? "Excellent performance. Keep it up!" : mean >= 50 ? "Good effort. More improvement needed." : "Needs significant improvement.",
      principalComment: "Report generated by the system.",
    });
  }

  res.json({ success: true, message: `Report cards generated for ${studentIds.length} students` });
});

// ---- ANNOUNCEMENTS ----
router.get("/schools/:institutionId/announcements", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const { audience } = req.query as Record<string, string>;
  const conditions = [eq(announcementsTable.institutionId, institutionId), eq(announcementsTable.isActive, true)];
  if (audience) conditions.push(eq(announcementsTable.audience, audience));

  const announcements = await db.select({ ann: announcementsTable, createdByName: usersTable.fullName })
    .from(announcementsTable)
    .leftJoin(usersTable, eq(announcementsTable.createdBy, usersTable.id))
    .where(and(...conditions));

  res.json(announcements.map(({ ann, createdByName }) => ({
    ...ann, createdByName, createdAt: ann.createdAt.toISOString(),
  })));
});

router.post("/schools/:institutionId/announcements", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);
  const parsed = CreateAnnouncementBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const session = req.session as Record<string, unknown>;
  const createdBy = (session.userId as number) ?? null;

  const [ann] = await db.insert(announcementsTable).values({ ...parsed.data, institutionId, createdBy }).returning();
  res.status(201).json({ ...ann, createdAt: ann.createdAt.toISOString() });
});

router.delete("/schools/:institutionId/announcements/:announcementId", async (req, res): Promise<void> => {
  const announcementId = parseInt(Array.isArray(req.params.announcementId) ? req.params.announcementId[0] : req.params.announcementId, 10);
  await db.update(announcementsTable).set({ isActive: false }).where(eq(announcementsTable.id, announcementId));
  res.json({ success: true, message: "Announcement deleted" });
});

// ---- SCHOOL STATS ----
router.get("/schools/:institutionId/stats", async (req, res): Promise<void> => {
  const institutionId = parseInt(Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId, 10);

  const [stuCount] = await db.select({ count: count() }).from(studentsTable).where(and(eq(studentsTable.institutionId, institutionId), eq(studentsTable.isActive, true)));
  const [teacherCount] = await db.select({ count: count() }).from(usersTable).where(and(eq(usersTable.institutionId, institutionId), eq(usersTable.role, "teacher")));
  const [classCount] = await db.select({ count: count() }).from(schoolClassesTable).where(eq(schoolClassesTable.institutionId, institutionId));
  const [subjectCount] = await db.select({ count: count() }).from(subjectsTable).where(eq(subjectsTable.institutionId, institutionId));
  const [examCount] = await db.select({ count: count() }).from(examsTable).where(and(eq(examsTable.institutionId, institutionId), eq(examsTable.status, "ongoing")));
  const [annCount] = await db.select({ count: count() }).from(announcementsTable).where(and(eq(announcementsTable.institutionId, institutionId), eq(announcementsTable.isActive, true)));

  const today = new Date().toISOString().split("T")[0];
  const todayAttendance = await db.select().from(attendanceTable).where(and(eq(attendanceTable.institutionId, institutionId), eq(attendanceTable.date, today)));
  const presentToday = todayAttendance.filter(a => a.status === "present").length;
  const todayAttendanceRate = todayAttendance.length > 0 ? Math.round((presentToday / todayAttendance.length) * 100) : 0;

  res.json({
    totalStudents: Number(stuCount.count),
    totalTeachers: Number(teacherCount.count),
    totalClasses: Number(classCount.count),
    totalSubjects: Number(subjectCount.count),
    todayAttendanceRate,
    activeExams: Number(examCount.count),
    recentAnnouncements: Number(annCount.count),
  });
});

export default router;
