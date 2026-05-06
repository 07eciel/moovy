import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { citiesTable } from "./cities";

export const lignesTable = pgTable("lignes", {
  id: serial("id").primaryKey(),
  numero: text("numero").notNull(),
  nom: text("nom").notNull(),
  variante: text("variante"),
  cityId: integer("city_id").notNull().references(() => citiesTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const arretsTable = pgTable("arrets", {
  id: serial("id").primaryKey(),
  ligneId: integer("ligne_id").notNull().references(() => lignesTable.id, { onDelete: "cascade" }),
  nom: text("nom").notNull(),
  ordre: integer("ordre").notNull(),
});

export const horairesTable = pgTable("horaires", {
  id: serial("id").primaryKey(),
  ligneId: integer("ligne_id").notNull().references(() => lignesTable.id, { onDelete: "cascade" }),
  heure: text("heure").notNull(),
  ordre: integer("ordre").notNull(),
});

export const insertLigneSchema = createInsertSchema(lignesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertArretSchema = createInsertSchema(arretsTable).omit({ id: true });
export const insertHoraireSchema = createInsertSchema(horairesTable).omit({ id: true });

export type InsertLigne = z.infer<typeof insertLigneSchema>;
export type Ligne = typeof lignesTable.$inferSelect;
export type Arret = typeof arretsTable.$inferSelect;
export type Horaire = typeof horairesTable.$inferSelect;
