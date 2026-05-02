import { pgTable, serial, timestamp, integer, real, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { institutionsTable } from "./institutions";
import { studentsTable } from "./students";
import { examsTable } from "./exams";

export const reportCardsTable = pgTable("report_cards", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => studentsTable.id),
  examId: integer("exam_id").notNull().references(() => examsTable.id),
  institutionId: integer("institution_id").notNull().references(() => institutionsTable.id),
  totalMarks: real("total_marks").notNull().default(0),
  maxTotalMarks: real("max_total_marks").notNull().default(0),
  mean: real("mean").notNull().default(0),
  grade: text("grade"),
  position: integer("position"),
  classSize: integer("class_size"),
  teacherComment: text("teacher_comment"),
  principalComment: text("principal_comment"),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertReportCardSchema = createInsertSchema(reportCardsTable).omit({ id: true, generatedAt: true, updatedAt: true });
export type InsertReportCard = z.infer<typeof insertReportCardSchema>;
export type ReportCard = typeof reportCardsTable.$inferSelect;
