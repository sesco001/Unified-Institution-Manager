import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { institutionsTable } from "./institutions";
import { usersTable } from "./users";

export const schoolClassesTable = pgTable("school_classes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  stream: text("stream"),
  level: text("level"),
  curriculumLevel: text("curriculum_level"), // pre_primary | lower_primary | upper_primary | junior_secondary | senior_secondary | primary | secondary
  institutionId: integer("institution_id").notNull().references(() => institutionsTable.id),
  teacherId: integer("teacher_id").references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSchoolClassSchema = createInsertSchema(schoolClassesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSchoolClass = z.infer<typeof insertSchoolClassSchema>;
export type SchoolClass = typeof schoolClassesTable.$inferSelect;
