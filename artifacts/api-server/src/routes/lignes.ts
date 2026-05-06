import { Router } from "express";
import { db, lignesTable, arretsTable, horairesTable, citiesTable } from "@workspace/db";
import { eq, ilike, sql, or } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middlewares/requireAuth";
import { CreateLigneBody } from "@workspace/api-zod";

const router = Router();

const DEFAULT_HORAIRES = [
  "05:00","06:00","07:00","08:00","09:00","10:00",
  "11:00","12:00","13:00","14:00","15:00","16:00",
  "17:00","18:00","19:00","20:00","21:00","22:00",
];

router.get("/lignes", async (req, res): Promise<void> => {
  const cityId = req.query.cityId ? parseInt(req.query.cityId as string, 10) : undefined;
  const q = req.query.q as string | undefined;

  let query = db.select({
    id: lignesTable.id,
    numero: lignesTable.numero,
    nom: lignesTable.nom,
    variante: lignesTable.variante,
    cityId: lignesTable.cityId,
    cityName: citiesTable.name,
    arretsCount: sql<number>`cast(count(${arretsTable.id}) as int)`,
  })
    .from(lignesTable)
    .leftJoin(citiesTable, eq(lignesTable.cityId, citiesTable.id))
    .leftJoin(arretsTable, eq(arretsTable.ligneId, lignesTable.id))
    .groupBy(lignesTable.id, citiesTable.name)
    .orderBy(lignesTable.numero)
    .$dynamic();

  if (cityId) {
    query = query.where(eq(lignesTable.cityId, cityId));
  } else if (q && q.trim()) {
    query = query.where(
      or(
        ilike(lignesTable.nom, `%${q}%`),
        ilike(lignesTable.numero, `%${q}%`),
        ilike(arretsTable.nom, `%${q}%`),
      )
    );
  }

  const lignes = await query;
  res.json(lignes);
});

router.get("/lignes/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [ligne] = await db.select({
    id: lignesTable.id,
    numero: lignesTable.numero,
    nom: lignesTable.nom,
    variante: lignesTable.variante,
    cityId: lignesTable.cityId,
    cityName: citiesTable.name,
  })
    .from(lignesTable)
    .leftJoin(citiesTable, eq(lignesTable.cityId, citiesTable.id))
    .where(eq(lignesTable.id, id));

  if (!ligne) { res.status(404).json({ error: "Ligne non trouvée" }); return; }

  const arrets = await db.select().from(arretsTable)
    .where(eq(arretsTable.ligneId, id))
    .orderBy(arretsTable.ordre);

  const horaires = await db.select().from(horairesTable)
    .where(eq(horairesTable.ligneId, id))
    .orderBy(horairesTable.ordre);

  res.json({
    ...ligne,
    cityName: ligne.cityName ?? "",
    arrets: arrets.map(a => ({ id: a.id, nom: a.nom, ordre: a.ordre })),
    horaires: horaires.map(h => h.heure),
  });
});

router.post("/lignes", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateLigneBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [newLigne] = await db.insert(lignesTable).values({
    numero: parsed.data.numero,
    nom: parsed.data.nom,
    variante: parsed.data.variante ?? null,
    cityId: parsed.data.cityId,
  }).returning();

  for (let i = 0; i < parsed.data.arrets.length; i++) {
    await db.insert(arretsTable).values({
      ligneId: newLigne.id,
      nom: parsed.data.arrets[i],
      ordre: i + 1,
    });
  }

  const horairesData = parsed.data.horaires?.length ? parsed.data.horaires : DEFAULT_HORAIRES;
  for (let i = 0; i < horairesData.length; i++) {
    await db.insert(horairesTable).values({
      ligneId: newLigne.id,
      heure: horairesData[i],
      ordre: i + 1,
    });
  }

  const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, newLigne.cityId));
  const arrets = await db.select().from(arretsTable).where(eq(arretsTable.ligneId, newLigne.id)).orderBy(arretsTable.ordre);
  const horaires = await db.select().from(horairesTable).where(eq(horairesTable.ligneId, newLigne.id)).orderBy(horairesTable.ordre);

  res.status(201).json({
    ...newLigne,
    cityName: city?.name ?? "",
    arrets: arrets.map(a => ({ id: a.id, nom: a.nom, ordre: a.ordre })),
    horaires: horaires.map(h => h.heure),
  });
});

router.put("/lignes/:id", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = CreateLigneBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [updated] = await db.update(lignesTable).set({
    numero: parsed.data.numero,
    nom: parsed.data.nom,
    variante: parsed.data.variante ?? null,
    cityId: parsed.data.cityId,
  }).where(eq(lignesTable.id, id)).returning();

  if (!updated) { res.status(404).json({ error: "Ligne non trouvée" }); return; }

  await db.delete(arretsTable).where(eq(arretsTable.ligneId, id));
  for (let i = 0; i < parsed.data.arrets.length; i++) {
    await db.insert(arretsTable).values({ ligneId: id, nom: parsed.data.arrets[i], ordre: i + 1 });
  }

  if (parsed.data.horaires?.length) {
    await db.delete(horairesTable).where(eq(horairesTable.ligneId, id));
    for (let i = 0; i < parsed.data.horaires.length; i++) {
      await db.insert(horairesTable).values({ ligneId: id, heure: parsed.data.horaires[i], ordre: i + 1 });
    }
  }

  const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, updated.cityId));
  const arrets = await db.select().from(arretsTable).where(eq(arretsTable.ligneId, id)).orderBy(arretsTable.ordre);
  const horaires = await db.select().from(horairesTable).where(eq(horairesTable.ligneId, id)).orderBy(horairesTable.ordre);

  res.json({
    ...updated,
    cityName: city?.name ?? "",
    arrets: arrets.map(a => ({ id: a.id, nom: a.nom, ordre: a.ordre })),
    horaires: horaires.map(h => h.heure),
  });
});

router.delete("/lignes/:id", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  await db.delete(lignesTable).where(eq(lignesTable.id, id));
  res.sendStatus(204);
});

export default router;
