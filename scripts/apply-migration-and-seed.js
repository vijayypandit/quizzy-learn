const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function run() {
  console.log("1. Applying incremental SQL migration 001_multi_role_platform.sql...");
  const sql = fs.readFileSync(
    path.join(process.cwd(), "prisma", "migrations", "001_multi_role_platform.sql"),
    "utf8"
  );

  // Split safely on semicolons outside $$ blocks
  const statements = [];
  let current = "";
  let inDollar = false;
  const lines = sql.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("--") || !trimmed) continue;
    const dollarMatches = trimmed.match(/\$\$/g);
    if (dollarMatches && dollarMatches.length % 2 === 1) {
      inDollar = !inDollar;
    }
    current += line + "\n";
    if (!inDollar && trimmed.endsWith(";")) {
      statements.push(current.trim());
      current = "";
    }
  }
  if (current.trim()) statements.push(current.trim());

  for (const stmt of statements) {
    await prisma.$executeRawUnsafe(stmt);
  }
  console.log(`   Executed ${statements.length} SQL statements successfully.`);

  console.log("2. Seeding baseline users & organization safely (idempotent upsert)...");
  const seedUsers = [
    { id: "user-super-1", name: "System Admin", email: "admin@quizmania.com", role: "SUPER_ADMIN" },
    { id: "user-creator-1", name: "Vijay Classes Faculty", email: "faculty@vijayclasses.com", role: "CREATOR" },
    { id: "creator-admin-001", name: "Quiz Mania Educator", email: "educator@quizmania.com", role: "CREATOR" },
    { id: "user-learner-1", name: "Rahul Sharma", email: "rahul@example.com", role: "LEARNER" },
    { id: "user-learner-2", name: "Priya Patel", email: "priya@example.com", role: "LEARNER" },
    { id: "learner-default-001", name: "Default Student", email: "student@quizmania.com", role: "LEARNER" },
  ];

  for (const u of seedUsers) {
    await prisma.$executeRawUnsafe(
      `INSERT INTO public.users (id, name, email, role) VALUES ($1, $2, $3, $4::"UserRole") ON CONFLICT (id) DO NOTHING`,
      u.id,
      u.name,
      u.email,
      u.role
    );
  }

  await prisma.$executeRawUnsafe(
    `INSERT INTO public.organizations (id, name, slug, description, purpose, status, "createdById")
     VALUES ($1, $2, $3, $4, $5, 'APPROVED'::"OrgStatus", $6)
     ON CONFLICT (id) DO NOTHING`,
    "org-vijay-classes-001",
    "Vijay Classes",
    "vijay-classes",
    "Leading competitive exams coaching academy.",
    "Competitive Exam Preparation & Certification",
    "user-creator-1"
  );

  // Link faculty to org
  await prisma.$executeRawUnsafe(
    `UPDATE public.users SET "orgId" = $1 WHERE id = $2 AND "orgId" IS NULL`,
    "org-vijay-classes-001",
    "user-creator-1"
  );

  const policies = await prisma.$queryRawUnsafe(
    `SELECT tablename, count(*)::int as policy_count FROM pg_policies WHERE schemaname = 'public' GROUP BY tablename ORDER BY tablename`
  );
  console.log("3. Verified RLS policies per table:");
  console.table(policies);

  const userCount = await prisma.$queryRawUnsafe(`SELECT count(*)::int as c FROM public.users`);
  const orgCount = await prisma.$queryRawUnsafe(`SELECT count(*)::int as c FROM public.organizations`);
  console.log("Users in DB:", userCount[0].c, "| Organizations in DB:", orgCount[0].c);
}

run()
  .catch((e) => {
    console.error("Migration failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
