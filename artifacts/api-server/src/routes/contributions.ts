import { Router } from "express";
import { db, contributionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { optionalAuth, requireAuth, requireAdmin } from "../middlewares/requireAuth";
import { CreateContributionBody, UpdateContributionBody } from "@workspace/api-zod";

const router = Router();

router.get("/contributions", optionalAuth, async (req, res): Promise<void> => {
  const status = req.query.status as string | undefined;
  const isAdmin = req.user?.role === "admin";

  let query = db.select().from(contributionsTable).$dynamic();
  if (status) {
    query = query.where(eq(contributionsTable.status, status));
  } else if (!isAdmin) {
    query = query.where(eq(contributionsTable.status, "approved"));
  }

  const contributions = await query.orderBy(contributionsTable.createdAt);
  res.json(contributions.map(c => ({
    ...c,
    createdAt: c.createdAt.toISOString(),
  })));
});

router.post("/contributions", async (req, res): Promise<void> => {
  const parsed = CreateContributionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [contribution] = await db.insert(contributionsTable).values({
    ligneId: parsed.data.ligneId ?? null,
    type: parsed.data.type,
    content: parsed.data.content,
    status: "pending",
    userName: parsed.data.userName,
  }).returning();

  res.status(201).json({ ...contribution, createdAt: contribution.createdAt.toISOString() });
});

router.patch("/contributions/:id", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UpdateContributionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [updated] = await db.update(contributionsTable)
    .set({ status: parsed.data.status })
    .where(eq(contributionsTable.id, id))
    .returning();

  if (!updated) { res.status(404).json({ error: "Contribution non trouvée" }); return; }
  res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
});

export default router;
