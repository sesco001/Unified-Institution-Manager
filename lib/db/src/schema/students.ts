import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { institutionsTable } from "./institutions";
import { schoolClassesTable } from "./school-classes";

export const studentsTable = pgTable("students", {
  id: serial("id").primaryKey(),
  admissionNumber: text("admission_number").notNull(),
  fullName: text("full_name").notNull(),
  dateOfBirth: text("date_of_birth"),
  gender: text("gender"), // male, female, other
  classId: integer("class_id").references(() => schoolClassesTable.id),
  institutionId: integer("institution_id").notNull().references(() => institutionsTable.id),
  parentName: text("parent_name"),
  parentPhone: text("parent_phone"),
  parentEmail: text("parent_email"),
  address: text("address"),
  photoUrl: text("photo_url"),
  isActive: boolean("is_active").notNull().default(true),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertStudentSchema = createInsertSchema(studentsTable).omit({ id: true, enrolledAt: true, updatedAt: true });
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof studentsTable.$inferSelect;
