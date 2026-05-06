import { Router } from "express";
import { db, citiesTable, lignesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";
import { CreateCityBody } from "@workspace/api-zod";

const router = Router();

router.get("/cities", async (_req, res): Promise<void> => {
  const cities = await db.select({
    id: citiesTable.id,
    name: citiesTable.name,
    lignesCount: sql<number>`cast(count(${lignesTable.id}) as int)`,
  })
    .from(citiesTable)
    .leftJoin(lignesTable, eq(lignesTable.cityId, citiesTable.id))
    .groupBy(citiesTable.id)
    .orderBy(citiesTable.name);

  res.json(cities);
});

router.get("/cities/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [city] = await db.select({
    id: citiesTable.id,
    name: citiesTable.name,
    lignesCount: sql<number>`cast(count(${lignesTable.id}) as int)`,
  })
    .from(citiesTable)
    .leftJoin(lignesTable, eq(lignesTable.cityId, citiesTable.id))
    .where(eq(citiesTable.id, id))
    .groupBy(citiesTable.id);

  if (!city) { res.status(404).json({ error: "Ville non trouvée" }); return; }
  res.json(city);
});

router.post("/cities", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateCityBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [city] = await db.insert(citiesTable).values({ name: parsed.data.name }).returning();
  res.status(201).json({ ...city, lignesCount: 0 });
});

router.put("/cities/:id", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = CreateCityBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [city] = await db.update(citiesTable).set({ name: parsed.data.name }).where(eq(citiesTable.id, id)).returning();
  if (!city) { res.status(404).json({ error: "Ville non trouvée" }); return; }
  res.json({ ...city, lignesCount: 0 });
});

router.delete("/cities/:id", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(citiesTable).where(eq(citiesTable.id, id));
  res.sendStatus(204);
});

export default router;
