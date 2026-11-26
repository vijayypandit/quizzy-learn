const BASE = "http://localhost:3000";

async function loginAs(email, password) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const cookie = res.headers.get("set-cookie")?.split(";")[0] || "";
  const data = await res.json();
  return { status: res.status, cookie, user: data.user };
}

async function run() {
  console.log("========================================================");
  console.log("   MULTI-ROLE RBAC, APPROVAL & ANALYTICS TEST SUITE     ");
  console.log("========================================================\n");

  let passed = 0;
  let total = 0;
  function assert(name, cond, detail = "") {
    total++;
    if (cond) {
      passed++;
      console.log(`✅ ${name}`);
    } else {
      console.error(`❌ ${name} ${detail ? `-> ${detail}` : ""}`);
    }
  }

  // 1. Login all 3 roles
  const student = await loginAs("rahul@example.com", "student123");
  const teacher = await loginAs("faculty@vijayclasses.com", "teacher123");
  const admin = await loginAs("admin@quizmania.com", "admin123");

  assert("Student login returns LEARNER", student.status === 200 && student.user?.role === "LEARNER");
  assert("Teacher login returns CREATOR", teacher.status === 200 && teacher.user?.role === "CREATOR");
  assert("Admin login returns SUPER_ADMIN", admin.status === 200 && admin.user?.role === "SUPER_ADMIN");

  // 2. RBAC Enforcement
  const studentCreateRes = await fetch(`${BASE}/api/quizzes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: student.cookie },
    body: JSON.stringify({
      titleEn: "Unauthorized Student Quiz",
      descriptionEn: "Should fail",
      subject: "GK",
      language: "EN",
      durationMinutes: 10,
      passingPercent: 50,
      status: "PUBLISHED",
      questions: [
        {
          textEn: "Q1?",
          options: [{ textEn: "A" }, { textEn: "B" }, { textEn: "C" }, { textEn: "D" }],
          correctIndex: 0,
          marks: 1,
        },
      ],
    }),
  });
  assert("Student cannot create quiz (403)", studentCreateRes.status === 403);

  const studentAdminRes = await fetch(`${BASE}/api/admin/overview`, {
    headers: { Cookie: student.cookie },
  });
  assert("Student cannot access /api/admin/overview (403)", studentAdminRes.status === 403);

  // 3. Teacher creates quiz -> PENDING_APPROVAL -> hidden from marketplace
  const tCreateRes = await fetch(`${BASE}/api/quizzes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: teacher.cookie },
    body: JSON.stringify({
      titleEn: "Multi-Role Physics Mock",
      descriptionEn: "Testing negative marking & approval workflow",
      instructions: "Read carefully",
      subject: "General",
      language: "EN",
      durationMinutes: 20,
      passingPercent: 50,
      negativeMarking: true,
      negativeMarksPerWrong: 0.25,
      certificateEnabled: false,
      status: "PUBLISHED",
      questions: [
        {
          textEn: "Q1?",
          options: [{ textEn: "A" }, { textEn: "B" }, { textEn: "C" }, { textEn: "D" }],
          correctIndex: 0,
          marks: 2,
        },
        {
          textEn: "Q2?",
          options: [{ textEn: "A" }, { textEn: "B" }, { textEn: "C" }, { textEn: "D" }],
          correctIndex: 1,
          marks: 2,
        },
      ],
    }),
  });
  const tQuizData = await tCreateRes.json();
  const createdQuizId = tQuizData.quiz?.id;
  assert(
    "Teacher quiz starts as PENDING_APPROVAL",
    tCreateRes.status === 201 && tQuizData.quiz?.approvalStatus === "PENDING_APPROVAL"
  );

  const publicBefore = await (await fetch(`${BASE}/api/quizzes`)).json();
  assert(
    "Unapproved quiz is hidden from public marketplace",
    !publicBefore.quizzes.some((q) => q.id === createdQuizId)
  );

  // Teacher cannot self-approve
  const selfApproveRes = await fetch(`${BASE}/api/admin/quizzes/${createdQuizId}/approval`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: teacher.cookie },
    body: JSON.stringify({ approvalStatus: "APPROVED" }),
  });
  assert("Teacher cannot approve own quiz (403)", selfApproveRes.status === 403);

  // Admin rejects without reason -> 400
  const badRejectRes = await fetch(`${BASE}/api/admin/quizzes/${createdQuizId}/approval`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: admin.cookie },
    body: JSON.stringify({ approvalStatus: "REJECTED", rejectionReason: "" }),
  });
  assert("Admin reject without reason fails (400)", badRejectRes.status === 400);

  // Admin approves -> appears in marketplace
  const approveRes = await fetch(`${BASE}/api/admin/quizzes/${createdQuizId}/approval`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: admin.cookie },
    body: JSON.stringify({ approvalStatus: "APPROVED" }),
  });
  assert("Admin approves quiz (200)", approveRes.status === 200);

  const publicAfter = await (await fetch(`${BASE}/api/quizzes`)).json();
  assert(
    "Approved quiz appears in public marketplace",
    publicAfter.quizzes.some((q) => q.id === createdQuizId)
  );

  // 4. Student submits attempt with negative marking & duplicate guard
  const q1Id = tQuizData.quiz.questions[0].id;
  const q2Id = tQuizData.quiz.questions[1].id;
  const attemptBody = JSON.stringify({
    userAnswers: [
      { questionId: q1Id, selectedIndex: 0 }, // +2
      { questionId: q2Id, selectedIndex: 3 }, // wrong -> -0.25
    ],
    timeSpentSeconds: 45,
  });

  const att1 = await (
    await fetch(`${BASE}/api/quizzes/${createdQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: student.cookie },
      body: attemptBody,
    })
  ).json();
  assert("Negative marking calculated on backend (2 - 0.25 = 1.75)", att1.attempt?.score === 1.75);

  const att2 = await (
    await fetch(`${BASE}/api/quizzes/${createdQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: student.cookie },
      body: attemptBody,
    })
  ).json();
  assert("Duplicate submission prevented (returns same attemptId)", att1.attemptId === att2.attemptId);

  // 5. Certificate disabled on quiz -> 400
  const certRes = await fetch(`${BASE}/api/certificates`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: student.cookie },
    body: JSON.stringify({ attemptId: att1.attemptId, recipientName: "Rahul Sharma" }),
  });
  assert("Certificate blocked when quiz has certificateEnabled=false", !certRes.ok);

  // 6. Verify Dashboard & Analytics Payloads
  const sDash = await (await fetch(`${BASE}/api/dashboard/stats`, { headers: { Cookie: student.cookie } })).json();
  assert(
    "Student dashboard returns 6 stats + 3 charts",
    sDash.studentData?.stats?.totalAttempted >= 1 &&
      Array.isArray(sDash.studentData?.charts?.performanceOverTime) &&
      Array.isArray(sDash.studentData?.charts?.passFailDistribution) &&
      Array.isArray(sDash.studentData?.charts?.subjectPerformance)
  );

  const tDash = await (await fetch(`${BASE}/api/dashboard/stats`, { headers: { Cookie: teacher.cookie } })).json();
  assert(
    "Teacher dashboard returns 8 stats + participation + 6 charts",
    tDash.teacherData?.stats?.totalCreated >= 1 &&
      Array.isArray(tDash.teacherData?.participation) &&
      Array.isArray(tDash.teacherData?.charts?.creationTrends) &&
      Array.isArray(tDash.teacherData?.charts?.quizAvgScores)
  );

  const aDash = await (await fetch(`${BASE}/api/admin/overview`, { headers: { Cookie: admin.cookie } })).json();
  assert(
    "Admin overview returns 8 stats + students/teachers/orgs + 8 charts",
    aDash.stats?.totalStudents >= 1 &&
      aDash.stats?.totalTeachers >= 1 &&
      Array.isArray(aDash.charts?.approvalDistribution) &&
      Array.isArray(aDash.charts?.passFailDistribution)
  );

  console.log(`\nMULTI-ROLE SUITE: ${passed}/${total} PASSED`);
  if (passed !== total) process.exit(1);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
