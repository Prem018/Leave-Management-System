import { db, usersTable, leaveBalancesTable, leaveRequestsTable } from "@workspace/db";
import bcrypt from "bcryptjs";

const LEAVE_TYPES = ["vacation", "sick", "personal", "emergency"];

async function seed() {
  console.log("Seeding database...");

  // Clear existing data
  await db.delete(leaveRequestsTable);
  await db.delete(leaveBalancesTable);
  await db.delete(usersTable);

  const passwordHash = await bcrypt.hash("password123", 10);

  // Create users
  const [manager] = await db.insert(usersTable).values({
    name: "Sarah Johnson",
    email: "manager@company.com",
    passwordHash,
    role: "manager",
    department: "Management",
  }).returning();

  const [alice] = await db.insert(usersTable).values({
    name: "Alice Smith",
    email: "alice@company.com",
    passwordHash,
    role: "employee",
    department: "Engineering",
  }).returning();

  const [bob] = await db.insert(usersTable).values({
    name: "Bob Williams",
    email: "bob@company.com",
    passwordHash,
    role: "employee",
    department: "Marketing",
  }).returning();

  const [carol] = await db.insert(usersTable).values({
    name: "Carol Davis",
    email: "carol@company.com",
    passwordHash,
    role: "employee",
    department: "Sales",
  }).returning();

  console.log("Users created:", [manager, alice, bob, carol].map(u => u.email));

  // Create leave balances for each employee
  const employees = [alice, bob, carol];
  for (const emp of employees) {
    await db.insert(leaveBalancesTable).values([
      { userId: emp.id, leaveType: "vacation", totalDays: 20, usedDays: 0 },
      { userId: emp.id, leaveType: "sick", totalDays: 10, usedDays: 0 },
      { userId: emp.id, leaveType: "personal", totalDays: 5, usedDays: 0 },
      { userId: emp.id, leaveType: "emergency", totalDays: 3, usedDays: 0 },
    ]);
  }

  // Manager also gets balances
  await db.insert(leaveBalancesTable).values([
    { userId: manager.id, leaveType: "vacation", totalDays: 25, usedDays: 0 },
    { userId: manager.id, leaveType: "sick", totalDays: 10, usedDays: 0 },
    { userId: manager.id, leaveType: "personal", totalDays: 5, usedDays: 0 },
    { userId: manager.id, leaveType: "emergency", totalDays: 3, usedDays: 0 },
  ]);

  console.log("Leave balances created.");

  // Create some sample leave requests
  const [req1] = await db.insert(leaveRequestsTable).values({
    userId: alice.id,
    leaveType: "vacation",
    startDate: "2026-03-20",
    endDate: "2026-03-25",
    reason: "Family vacation to Hawaii",
    status: "approved",
    managerComment: "Approved. Enjoy your vacation!",
    reviewedBy: manager.id,
  }).returning();

  // Update alice's vacation balance
  await db.execute(`UPDATE leave_balances SET used_days = 6 WHERE user_id = ${alice.id} AND leave_type = 'vacation'`);

  await db.insert(leaveRequestsTable).values({
    userId: bob.id,
    leaveType: "sick",
    startDate: "2026-03-15",
    endDate: "2026-03-16",
    reason: "Flu and fever",
    status: "approved",
    managerComment: "Get well soon!",
    reviewedBy: manager.id,
  });

  await db.execute(`UPDATE leave_balances SET used_days = 2 WHERE user_id = ${bob.id} AND leave_type = 'sick'`);

  await db.insert(leaveRequestsTable).values({
    userId: carol.id,
    leaveType: "personal",
    startDate: "2026-03-30",
    endDate: "2026-03-30",
    reason: "Personal appointment",
    status: "pending",
  });

  await db.insert(leaveRequestsTable).values({
    userId: alice.id,
    leaveType: "personal",
    startDate: "2026-04-10",
    endDate: "2026-04-10",
    reason: "Doctor's appointment",
    status: "pending",
  });

  await db.insert(leaveRequestsTable).values({
    userId: bob.id,
    leaveType: "vacation",
    startDate: "2026-04-20",
    endDate: "2026-04-24",
    reason: "Spring break trip",
    status: "rejected",
    managerComment: "Peak project deadline. Please reschedule.",
    reviewedBy: manager.id,
  });

  console.log("Sample leave requests created.");
  console.log("\nDemo Accounts:");
  console.log("  Manager: manager@company.com / password123");
  console.log("  Employee: alice@company.com / password123");
  console.log("  Employee: bob@company.com / password123");
  console.log("  Employee: carol@company.com / password123");
  console.log("\nSeed complete!");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
