import { pgTable, serial, timestamp, integer, real, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { institutionsTable } from "./institutions";
import { studentsTable } from "./students";
import { subjectsTable } from "./subjects";
import { examsTable } from "./exams";
import { usersTable } from "./users";

export const marksTable = pgTable("marks", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => studentsTable.id),
  subjectId: integer("subject_id").notNull().references(() => subjectsTable.id),
  examId: integer("exam_id").notNull().references(() => examsTable.id),
  institutionId: integer("institution_id").notNull().references(() => institutionsTable.id),
  marksObtained: real("marks_obtained").notNull(),
  maxMarks: real("max_marks").notNull().default(100),
  grade: text("grade"),
  remarks: text("remarks"),
  uploadedBy: integer("uploaded_by").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertMarkSchema = createInsertSchema(marksTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertMark = z.infer<typeof insertMarkSchema>;
export type Mark = typeof marksTable.$inferSelect;
