import { pgTable, text, serial, timestamp, integer, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { lignesTable } from "./lignes";

export const contributionsTable = pgTable("contributions", {
  id: serial("id").primaryKey(),
  ligneId: integer("ligne_id").references(() => lignesTable.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  content: text("content").notNull(),
  status: text("status").notNull().default("pending"),
  userName: text("user_name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contributionLikesTable = pgTable("contribution_likes", {
  id: serial("id").primaryKey(),
  contributionId: integer("contribution_id").notNull().references(() => contributionsTable.id, { onDelete: "cascade" }),
  userIdentifier: text("user_identifier").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique("contribution_likes_unique").on(table.contributionId, table.userIdentifier),
]);

export const insertContributionSchema = createInsertSchema(contributionsTable).omit({ id: true, createdAt: true });
export type InsertContribution = z.infer<typeof insertContributionSchema>;
export type Contribution = typeof contributionsTable.$inferSelect;
