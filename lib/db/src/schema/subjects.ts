import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { institutionsTable } from "./institutions";
import { schoolClassesTable } from "./school-classes";
import { usersTable } from "./users";

export const subjectsTable = pgTable("subjects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code"),
  classId: integer("class_id").references(() => schoolClassesTable.id),
  institutionId: integer("institution_id").notNull().references(() => institutionsTable.id),
  teacherId: integer("teacher_id").references(() => usersTable.id),
  isCore: boolean("is_core").default(true),
  maxMarks: integer("max_marks").default(100),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSubjectSchema = createInsertSchema(subjectsTable).omit({ id: true, createdAt: true });
export type InsertSubject = z.infer<typeof insertSubjectSchema>;
export type Subject = typeof subjectsTable.$inferSelect;
