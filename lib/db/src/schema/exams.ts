import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { institutionsTable } from "./institutions";
import { schoolClassesTable } from "./school-classes";

export const examsTable = pgTable("exams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  term: text("term").notNull(),
  year: text("year").notNull(),
  startDate: text("start_date"),
  endDate: text("end_date"),
  institutionId: integer("institution_id").notNull().references(() => institutionsTable.id),
  classId: integer("class_id").references(() => schoolClassesTable.id),
  status: text("status").notNull().default("upcoming"), // upcoming, ongoing, completed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertExamSchema = createInsertSchema(examsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertExam = z.infer<typeof insertExamSchema>;
export type Exam = typeof examsTable.$inferSelect;
