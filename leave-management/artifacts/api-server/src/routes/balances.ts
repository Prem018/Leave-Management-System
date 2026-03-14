import { Router, type IRouter, type Request, type Response } from "express";
import { db, leaveBalancesTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { UpdateBalanceBody } from "@workspace/api-zod";

const router: IRouter = Router();

function requireAuth(req: Request, res: Response): number | null {
  if (!req.session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return req.session.userId;
}

router.get("/balances", async (req: Request, res: Response): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const [currentUser] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!currentUser) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  let targetUserId: number | undefined;

  if (currentUser.role === "manager") {
    if (req.query.userId) {
      const rawId = Array.isArray(req.query.userId) ? req.query.userId[0] : req.query.userId;
      const parsed = parseInt(rawId as string, 10);
      if (!isNaN(parsed)) targetUserId = parsed;
    }
  } else {
    targetUserId = userId;
  }

  const rows = await db
    .select({
      id: leaveBalancesTable.id,
      userId: leaveBalancesTable.userId,
      leaveType: leaveBalancesTable.leaveType,
      totalDays: leaveBalancesTable.totalDays,
      usedDays: leaveBalancesTable.usedDays,
      userName: usersTable.name,
    })
    .from(leaveBalancesTable)
    .innerJoin(usersTable, eq(leaveBalancesTable.userId, usersTable.id))
    .where(targetUserId !== undefined ? eq(leaveBalancesTable.userId, targetUserId) : undefined)
    .orderBy(usersTable.name, leaveBalancesTable.leaveType);

  const result = rows.map((r) => ({
    ...r,
    remainingDays: Math.max(0, r.totalDays - r.usedDays),
  }));

  res.json(result);
});

router.put("/balances/:userId", async (req: Request, res: Response): Promise<void> => {
  const currentUserId = requireAuth(req, res);
  if (!currentUserId) return;

  const [currentUser] = await db.select().from(usersTable).where(eq(usersTable.id, currentUserId));
  if (!currentUser || currentUser.role !== "manager") {
    res.status(403).json({ error: "Only managers can update leave balances" });
    return;
  }

  const parsed = UpdateBalanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const targetUserId = parseInt(rawId, 10);
  const { leaveType, totalDays } = parsed.data;

  const [existing] = await db
    .select()
    .from(leaveBalancesTable)
    .where(and(eq(leaveBalancesTable.userId, targetUserId), eq(leaveBalancesTable.leaveType, leaveType)));

  let balance;
  if (existing) {
    [balance] = await db
      .update(leaveBalancesTable)
      .set({ totalDays })
      .where(eq(leaveBalancesTable.id, existing.id))
      .returning();
  } else {
    [balance] = await db
      .insert(leaveBalancesTable)
      .values({ userId: targetUserId, leaveType, totalDays, usedDays: 0 })
      .returning();
  }

  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, targetUserId));

  res.json({
    id: balance.id,
    userId: balance.userId,
    leaveType: balance.leaveType,
    totalDays: balance.totalDays,
    usedDays: balance.usedDays,
    remainingDays: Math.max(0, balance.totalDays - balance.usedDays),
    userName: user?.name ?? "",
  });
});

export default router;
