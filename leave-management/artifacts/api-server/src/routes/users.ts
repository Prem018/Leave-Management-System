import { Router, type IRouter, type Request, type Response } from "express";
import { db, usersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/users", async (req: Request, res: Response): Promise<void> => {
  const users = await db.select({
    id: usersTable.id,
    name: usersTable.name,
    email: usersTable.email,
    role: usersTable.role,
    department: usersTable.department,
    createdAt: usersTable.createdAt,
  }).from(usersTable).orderBy(usersTable.name);

  res.json(users.map(u => ({ ...u, createdAt: u.createdAt.toISOString() })));
});

export default router;
