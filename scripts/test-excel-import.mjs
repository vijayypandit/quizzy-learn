import fs from "fs";
import path from "path";
import crypto from "crypto";
import ExcelJS from "exceljs";
import { PrismaClient } from "@prisma/client";

const BASE = process.env.QUIZZY_BASE_URL || "http://localhost:3000";

function loadNextAuthSecret() {
  if (process.env.NEXTAUTH_SECRET) return process.env.NEXTAUTH_SECRET.trim();
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^NEXTAUTH_SECRET="?([^"]+)"?$/);
      if (m) return m[1].trim();
    }
  }
  throw new Error("NEXTAUTH_SECRET not found in env or .env");
}

function signSessionCookie(user, secret) {
  const payload = {
    ...user,
    exp: Date.now() + 3600 * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sigB64 = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest()
    .toString("base64url");
  return `qm-session=${payloadB64}.${sigB64}`;
}

async function uploadFile(cookie, filename, mimeType, buffer) {
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType }), filename);
  return fetch(`${BASE}/api/quizzes/import-questions`, {
    method: "POST",
    headers: cookie ? { Cookie: cookie } : undefined,
    body: form,
  });
}

async function run() {
  let passed = 0;
  let total = 0;
  function assert(name, condition, detail = "") {
    total++;
    if (condition) {
      passed++;
      console.log(`PASS ${name}`);
    } else {
      console.error(`FAIL ${name}${detail ? ` (${detail})` : ""}`);
    }
  }

  // 1. Unauthenticated checks
  const unauthTemplate = await fetch(`${BASE}/api/quizzes/import-questions/template`);
  assert("unauthenticated template download is denied (401)", unauthTemplate.status === 401);

  const unauthUpload = await uploadFile(
    "",
    "test.csv",
    "text/csv",
    Buffer.from("Question,Option A,Option B,Option C,Option D,Correct Answer\nQ?,A,B,C,D,A")
  );
  assert("unauthenticated spreadsheet upload is denied (401)", unauthUpload.status === 401);

  const secret = loadNextAuthSecret();
  const prisma = new PrismaClient();
  const users = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, email: true, role: true, orgId: true },
  });
  const approvedOrgs = new Set(
    (
      await prisma.organization.findMany({
        where: { status: "APPROVED" },
        select: { id: true },
      })
    ).map((o) => o.id)
  );
  await prisma.$disconnect();

  const learnerUser = users.find((u) => u.role === "LEARNER");
  const creatorUser = users.find(
    (u) => u.role === "CREATOR" && (!u.orgId || approvedOrgs.has(u.orgId))
  );
  const adminUser = users.find((u) => u.role === "SUPER_ADMIN");

  const learnerCookie = learnerUser ? signSessionCookie(learnerUser, secret) : "";
  const creatorCookie = creatorUser ? signSessionCookie(creatorUser, secret) : "";
  const adminCookie = adminUser ? signSessionCookie(adminUser, secret) : "";

  if (!adminCookie) {
    throw new Error("No active SUPER_ADMIN user found in database to run import tests.");
  }

  // 2. Student (LEARNER) RBAC denial checks
  if (learnerCookie) {
    const studentTemplate = await fetch(`${BASE}/api/quizzes/import-questions/template`, {
      headers: { Cookie: learnerCookie },
    });
    assert("student template download is denied (403)", studentTemplate.status === 403);

    const studentUpload = await uploadFile(
      learnerCookie,
      "test.csv",
      "text/csv",
      Buffer.from("Question,Option A,Option B,Option C,Option D,Correct Answer\nQ?,A,B,C,D,A")
    );
    assert("student spreadsheet upload is denied (403)", studentUpload.status === 403);
  } else {
    console.log("SKIP student RBAC checks (no active LEARNER user in DB).");
  }

  const uploaderCookie = creatorCookie || adminCookie;
  const uploaderLabel = creatorCookie ? "creator" : "admin (no active CREATOR in DB)";

  // 3. Creator/Admin downloads .xlsx template and re-uploads it (round-trip)
  const creatorTemplate = await fetch(`${BASE}/api/quizzes/import-questions/template`, {
    headers: { Cookie: uploaderCookie },
  });
  assert(
    `${uploaderLabel} downloads .xlsx template (200)`,
    creatorTemplate.status === 200 &&
      creatorTemplate.headers
        .get("content-type")
        ?.includes("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
  );
  const templateBuffer = Buffer.from(await creatorTemplate.arrayBuffer());
  const roundTripRes = await uploadFile(
    uploaderCookie,
    "quiz-questions-template.xlsx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    templateBuffer
  );
  const roundTripData = await roundTripRes.json();
  assert(
    `${uploaderLabel} uploads downloaded .xlsx template cleanly (2 questions)`,
    roundTripRes.status === 200 &&
      roundTripData.importedCount === 2 &&
      roundTripData.questions[0]?.correctIndex === 2 &&
      roundTripData.questions[1]?.correctIndex === 1
  );

  // 4. Admin uploads CSV with mixed answer formats (A/B/C/D, 1-4, exact text) + quoted commas + 1 invalid row
  const csvContent = [
    "Question,Option A,Option B,Option C,Option D,Correct Answer,Marks,Explanation",
    '"Which city is the capital of Nepal?",Kathmandu,Pokhara,Lalitpur,Biratnagar,A,2,"Kathmandu is the capital city."',
    "Which mountain is the highest peak in the world?,K2,Kangchenjunga,Mount Everest,Lhotse,3,1,Mount Everest is 8848.86m tall.",
    "Which river is known as Sapta Koshi?,Karnali,Gandaki,Koshi,Mahakali,Koshi,1,Koshi has seven tributaries.",
    "Broken row missing option D?,One,Two,Three,,B,1,Should be skipped with row error.",
  ].join("\n");

  const csvRes = await uploadFile(adminCookie, "nepal-gk.csv", "text/csv", Buffer.from(csvContent, "utf8"));
  const csvData = await csvRes.json();
  assert(
    "admin imports valid CSV rows and reports row-level warning for invalid row",
    csvRes.status === 200 &&
      csvData.importedCount === 3 &&
      csvData.questions[0]?.correctIndex === 0 &&
      csvData.questions[0]?.marks === 2 &&
      csvData.questions[1]?.correctIndex === 2 &&
      csvData.questions[2]?.correctIndex === 2 &&
      csvData.errors?.length === 1 &&
      csvData.errors[0].includes("Row 5")
  );

  // 5. Over 30 questions in .xlsx should be rejected (400)
  const wb31 = new ExcelJS.Workbook();
  const ws31 = wb31.addWorksheet("Questions");
  ws31.addRow(["Question", "Option A", "Option B", "Option C", "Option D", "Correct Answer"]);
  for (let i = 1; i <= 31; i++) {
    ws31.addRow([`Question ${i}?`, "A1", "B1", "C1", "D1", "A"]);
  }
  const buf31 = Buffer.from(await wb31.xlsx.writeBuffer());
  const res31 = await uploadFile(
    adminCookie,
    "too-many.xlsx",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buf31
  );
  assert("more than 30 questions in Excel is rejected (400)", res31.status === 400);

  // 6. Unsupported file extension rejected (400)
  const badExtRes = await uploadFile(
    uploaderCookie,
    "notes.txt",
    "text/plain",
    Buffer.from("Question,Option A,Option B,Option C,Option D,Correct Answer\nQ?,A,B,C,D,A")
  );
  assert("unsupported file extension (.txt) is rejected (400)", badExtRes.status === 400);

  console.log(`\nEXCEL IMPORT TESTS: ${passed}/${total} passed`);
  if (passed !== total) process.exitCode = 1;
}

run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
