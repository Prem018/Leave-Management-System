import { Router, type IRouter, type Request, type Response } from "express";
import { db, leaveRequestsTable, usersTable, leaveBalancesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateLeaveBody, UpdateLeaveBody } from "@workspace/api-zod";

const router: IRouter = Router();

function requireAuth(req: Request, res: Response): number | null {
  if (!req.session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return req.session.userId;
}

async function getLeaveWithUser(id: number) {
  const rows = await db
    .select({
      id: leaveRequestsTable.id,
      userId: leaveRequestsTable.userId,
      leaveType: leaveRequestsTable.leaveType,
      startDate: leaveRequestsTable.startDate,
      endDate: leaveRequestsTable.endDate,
      reason: leaveRequestsTable.reason,
      status: leaveRequestsTable.status,
      managerComment: leaveRequestsTable.managerComment,
      reviewedBy: leaveRequestsTable.reviewedBy,
      createdAt: leaveRequestsTable.createdAt,
      updatedAt: leaveRequestsTable.updatedAt,
      userName: usersTable.name,
      userEmail: usersTable.email,
    })
    .from(leaveRequestsTable)
    .innerJoin(usersTable, eq(leaveRequestsTable.userId, usersTable.id))
    .where(eq(leaveRequestsTable.id, id));

  if (!rows[0]) return null;

  const row = rows[0];
  let reviewedByName: string | null = null;
  if (row.reviewedBy) {
    const [manager] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, row.reviewedBy));
    reviewedByName = manager?.name ?? null;
  }

  return {
    ...row,
    reviewedByName,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function countDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = end.getTime() - start.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
}

router.get("/leaves", async (req: Request, res: Response): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const [currentUser] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!currentUser) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  const conditions = [];

  if (currentUser.role !== "manager") {
    conditions.push(eq(leaveRequestsTable.userId, userId));
  } else if (req.query.userId) {
    const rawId = Array.isArray(req.query.userId) ? req.query.userId[0] : req.query.userId;
    const filterId = parseInt(rawId as string, 10);
    if (!isNaN(filterId)) {
      conditions.push(eq(leaveRequestsTable.userId, filterId));
    }
  }

  if (req.query.status) {
    conditions.push(eq(leaveRequestsTable.status, req.query.status as string));
  }

  const rows = await db
    .select({
      id: leaveRequestsTable.id,
      userId: leaveRequestsTable.userId,
      leaveType: leaveRequestsTable.leaveType,
      startDate: leaveRequestsTable.startDate,
      endDate: leaveRequestsTable.endDate,
      reason: leaveRequestsTable.reason,
      status: leaveRequestsTable.status,
      managerComment: leaveRequestsTable.managerComment,
      reviewedBy: leaveRequestsTable.reviewedBy,
      createdAt: leaveRequestsTable.createdAt,
      updatedAt: leaveRequestsTable.updatedAt,
      userName: usersTable.name,
      userEmail: usersTable.email,
    })
    .from(leaveRequestsTable)
    .innerJoin(usersTable, eq(leaveRequestsTable.userId, usersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(leaveRequestsTable.createdAt);

  const result = await Promise.all(rows.map(async (row) => {
    let reviewedByName: string | null = null;
    if (row.reviewedBy) {
      const [manager] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, row.reviewedBy));
      reviewedByName = manager?.name ?? null;
    }
    return {
      ...row,
      reviewedByName,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }));

  res.json(result);
});

router.post("/leaves", async (req: Request, res: Response): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const parsed = CreateLeaveBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { leaveType, startDate, endDate, reason } = parsed.data;

  if (new Date(endDate) < new Date(startDate)) {
    res.status(400).json({ error: "End date must be on or after start date" });
    return;
  }

  const [leave] = await db
    .insert(leaveRequestsTable)
    .values({ userId, leaveType, startDate, endDate, reason, status: "pending" })
    .returning();

  const result = await getLeaveWithUser(leave.id);
  res.status(201).json(result);
});

router.get("/leaves/:id", async (req: Request, res: Response): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  const result = await getLeaveWithUser(id);
  if (!result) {
    res.status(404).json({ error: "Leave request not found" });
    return;
  }

  res.json(result);
});

router.patch("/leaves/:id", async (req: Request, res: Response): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const [currentUser] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!currentUser || currentUser.role !== "manager") {
    res.status(403).json({ error: "Only managers can approve or reject leave requests" });
    return;
  }

  const parsed = UpdateLeaveBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  const [existingLeave] = await db.select().from(leaveRequestsTable).where(eq(leaveRequestsTable.id, id));
  if (!existingLeave) {
    res.status(404).json({ error: "Leave request not found" });
    return;
  }

  const { status, managerComment } = parsed.data;

  await db
    .update(leaveRequestsTable)
    .set({ status, managerComment: managerComment ?? null, reviewedBy: userId })
    .where(eq(leaveRequestsTable.id, id));

  // Update leave balances when approved
  if (status === "approved" && existingLeave.status !== "approved") {
    const days = countDays(existingLeave.startDate, existingLeave.endDate);
    const [balance] = await db
      .select()
      .from(leaveBalancesTable)
      .where(and(eq(leaveBalancesTable.userId, existingLeave.userId), eq(leaveBalancesTable.leaveType, existingLeave.leaveType)));

    if (balance) {
      await db
        .update(leaveBalancesTable)
        .set({ usedDays: balance.usedDays + days })
        .where(eq(leaveBalancesTable.id, balance.id));
    }
  }

  // Revert balance if previously approved and now rejected
  if (status === "rejected" && existingLeave.status === "approved") {
    const days = countDays(existingLeave.startDate, existingLeave.endDate);
    const [balance] = await db
      .select()
      .from(leaveBalancesTable)
      .where(and(eq(leaveBalancesTable.userId, existingLeave.userId), eq(leaveBalancesTable.leaveType, existingLeave.leaveType)));

    if (balance) {
      await db
        .update(leaveBalancesTable)
        .set({ usedDays: Math.max(0, balance.usedDays - days) })
        .where(eq(leaveBalancesTable.id, balance.id));
    }
  }

  const result = await getLeaveWithUser(id);
  res.json(result);
});

router.delete("/leaves/:id", async (req: Request, res: Response): Promise<void> => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  const [leave] = await db.select().from(leaveRequestsTable).where(eq(leaveRequestsTable.id, id));
  if (!leave) {
    res.status(404).json({ error: "Leave request not found" });
    return;
  }

  const [currentUser] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (leave.userId !== userId && currentUser?.role !== "manager") {
    res.status(403).json({ error: "You can only cancel your own leave requests" });
    return;
  }

  await db.delete(leaveRequestsTable).where(eq(leaveRequestsTable.id, id));
  res.sendStatus(204);
});

export default router;
