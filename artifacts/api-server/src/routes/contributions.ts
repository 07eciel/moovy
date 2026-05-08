import { Router } from "express";
import { db, contributionsTable, contributionLikesTable } from "@workspace/db";
import { and, count, desc, eq, ne, sql } from "drizzle-orm";
import { optionalAuth, requireAuth, requireAdmin } from "../middlewares/requireAuth";
import { CreateContributionBody, UpdateContributionBody, LikeContributionBody, UnlikeContributionBody } from "@workspace/api-zod";

const router = Router();

function mapContrib(c: {
  id: number;
  ligneId: number | null;
  type: string;
  content: string;
  status: string;
  userName: string;
  createdAt: Date;
  likesCount: number;
  userHasLiked: boolean;
}) {
  return {
    ...c,
    likesCount: Number(c.likesCount),
    createdAt: c.createdAt.toISOString(),
  };
}

router.get("/contributions", optionalAuth, async (req, res): Promise<void> => {
  const status = req.query.status as string | undefined;
  const userIdentifier = req.query.userIdentifier as string | undefined;
  const isAdmin = req.user?.role === "admin";

  const hasLikedExpr = userIdentifier
    ? sql<boolean>`EXISTS (
        SELECT 1 FROM contribution_likes cl
        WHERE cl.contribution_id = ${contributionsTable.id}
          AND cl.user_identifier = ${userIdentifier}
      )`
    : sql<boolean>`false`;

  let query = db
    .select({
      id: contributionsTable.id,
      ligneId: contributionsTable.ligneId,
      type: contributionsTable.type,
      content: contributionsTable.content,
      status: contributionsTable.status,
      userName: contributionsTable.userName,
      createdAt: contributionsTable.createdAt,
      likesCount: count(contributionLikesTable.id).as("likes_count"),
      userHasLiked: hasLikedExpr,
    })
    .from(contributionsTable)
    .leftJoin(
      contributionLikesTable,
      eq(contributionLikesTable.contributionId, contributionsTable.id),
    )
    .groupBy(contributionsTable.id)
    .orderBy(desc(contributionsTable.createdAt))
    .$dynamic();

  if (status) {
    query = query.where(eq(contributionsTable.status, status));
  } else if (!isAdmin) {
    query = query.where(ne(contributionsTable.status, "rejected"));
  }

  const contributions = await query;
  res.json(contributions.map(mapContrib));
});

router.post("/contributions", async (req, res): Promise<void> => {
  const parsed = CreateContributionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [contribution] = await db
    .insert(contributionsTable)
    .values({
      ligneId: parsed.data.ligneId ?? null,
      type: parsed.data.type,
      content: parsed.data.content,
      status: "pending",
      userName: parsed.data.userName,
    })
    .returning();

  res.status(201).json({
    ...contribution,
    likesCount: 0,
    userHasLiked: false,
    createdAt: contribution.createdAt.toISOString(),
  });
});

router.patch("/contributions/:id", requireAuth, requireAdmin, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const parsed = UpdateContributionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(contributionsTable)
    .set({ status: parsed.data.status })
    .where(eq(contributionsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Contribution non trouvée" });
    return;
  }

  const [likesResult] = await db
    .select({ likesCount: count(contributionLikesTable.id) })
    .from(contributionLikesTable)
    .where(eq(contributionLikesTable.contributionId, id));

  res.json({
    ...updated,
    likesCount: Number(likesResult?.likesCount ?? 0),
    userHasLiked: false,
    createdAt: updated.createdAt.toISOString(),
  });
});

router.post("/contributions/:id/like", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const parsed = LikeContributionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const exists = await db
    .select({ id: contributionsTable.id })
    .from(contributionsTable)
    .where(eq(contributionsTable.id, id));

  if (!exists.length) {
    res.status(404).json({ error: "Contribution non trouvée" });
    return;
  }

  await db
    .insert(contributionLikesTable)
    .values({ contributionId: id, userIdentifier: parsed.data.userIdentifier })
    .onConflictDoNothing();

  const [likesResult] = await db
    .select({ likesCount: count(contributionLikesTable.id) })
    .from(contributionLikesTable)
    .where(eq(contributionLikesTable.contributionId, id));

  res.json({
    likesCount: Number(likesResult?.likesCount ?? 0),
    userHasLiked: true,
  });
});

router.delete("/contributions/:id/like", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const parsed = UnlikeContributionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await db
    .delete(contributionLikesTable)
    .where(
      and(
        eq(contributionLikesTable.contributionId, id),
        eq(contributionLikesTable.userIdentifier, parsed.data.userIdentifier),
      ),
    );

  const [likesResult] = await db
    .select({ likesCount: count(contributionLikesTable.id) })
    .from(contributionLikesTable)
    .where(eq(contributionLikesTable.contributionId, id));

  res.json({
    likesCount: Number(likesResult?.likesCount ?? 0),
    userHasLiked: false,
  });
});

export default router;
