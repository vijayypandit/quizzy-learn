const BASE = process.env.QUIZZY_BASE_URL || "http://localhost:3000";

async function login(email, password) {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await response.json();
  return {
    status: response.status,
    cookie: response.headers.get("set-cookie")?.split(";")[0] || "",
    user: data.user,
  };
}

async function run() {
  let passed = 0;
  let total = 0;
  function assert(name, condition) {
    total++;
    if (condition) {
      passed++;
      console.log(`PASS ${name}`);
    } else {
      console.error(`FAIL ${name}`);
    }
  }

  const deniedAdmin = await fetch(`${BASE}/api/admin/overview?role=SUPER_ADMIN`);
  assert("role query parameter does not grant admin API access", deniedAdmin.status === 403);

  const unauthenticatedCreate = await fetch(`${BASE}/api/quizzes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert("unauthenticated quiz creation is denied", unauthenticatedCreate.status === 401);

  const unauthenticatedDraftList = await fetch(
    `${BASE}/api/quizzes?includeDrafts=true&includeAllApprovals=true`
  );
  assert("unauthenticated private quiz listing is denied", unauthenticatedDraftList.status === 401);

  const unauthenticatedDashboard = await fetch(`${BASE}/api/dashboard/stats`);
  assert("unauthenticated dashboard statistics are denied", unauthenticatedDashboard.status === 401);

  const unauthenticatedUpdate = await fetch(`${BASE}/api/quizzes/quiz-world-map-001`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ titleEn: "Unauthorized edit" }),
  });
  assert("unauthenticated quiz updates are denied", unauthenticatedUpdate.status === 401);

  const unauthenticatedAttempt = await fetch(`${BASE}/api/quizzes/quiz-world-map-001/attempt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "user-super-1", userAnswers: [] }),
  });
  assert("anonymous attempt impersonation is denied", unauthenticatedAttempt.status === 401);

  const removedRegistration = await fetch(`${BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: "forged-admin", name: "Forged", email: "forged@example.com", role: "SUPER_ADMIN" }),
  });
  assert("removed legacy registration endpoint returns 404", removedRegistration.status === 404);

  const removedQuestionDelete = await fetch(
    `${BASE}/api/quizzes/quiz-world-map-001/questions/unknown-question`,
    { method: "DELETE" }
  );
  assert("removed legacy question delete endpoint returns 404", removedQuestionDelete.status === 404);

  const unauthenticatedOrganizationList = await fetch(`${BASE}/api/organizations`);
  assert("organization administration data is not public", unauthenticatedOrganizationList.status === 403);

  const unauthenticatedOrganizationCreate = await fetch(`${BASE}/api/organizations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Forged Organization", email: "forged@example.com" }),
  });
  assert("unauthenticated organization creation is denied", unauthenticatedOrganizationCreate.status === 401);

  const unauthenticatedOrganizationApproval = await fetch(
    `${BASE}/api/organizations/org-vijay-classes-001/status`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "APPROVED" }),
    }
  );
  assert("organization approval requires an admin session", unauthenticatedOrganizationApproval.status === 403);

  const removedMemberInvite = await fetch(
    `${BASE}/api/organizations/org-vijay-classes-001/members`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "forged@example.com" }),
    }
  );
  assert("removed legacy organization invitations endpoint returns 404", removedMemberInvite.status === 404);

  const unauthenticatedCertificate = await fetch(`${BASE}/api/certificates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attemptId: "attempt-demo-1", recipientName: "Admin" }),
  });
  assert("anonymous certificate issuance is denied", unauthenticatedCertificate.status === 401);

  const quizzesResponse = await fetch(`${BASE}/api/quizzes`);
  const quizzesData = await quizzesResponse.json();
  const creatorFilterResponse = await fetch(
    `${BASE}/api/quizzes?creatorId=creator-admin-001`
  );
  const creatorFilterData = await creatorFilterResponse.json();
  assert(
    "creator filters cannot expose drafts or unapproved quizzes",
    creatorFilterResponse.status === 200 &&
      creatorFilterData.quizzes?.every(
        (quiz) => quiz.status === "PUBLISHED" && quiz.approvalStatus === "APPROVED"
      )
  );
  const quizId = quizzesData.quizzes?.[0]?.id;
  const unauthenticatedStart = quizId
    ? await fetch(`${BASE}/api/quizzes/${quizId}/start`, { method: "POST" })
    : null;
  assert("anonymous quiz attempt sessions are denied", unauthenticatedStart?.status === 401);
  const publicDetailResponse = quizId
    ? await fetch(`${BASE}/api/quizzes/${quizId}`)
    : null;
  const publicDetail = publicDetailResponse ? await publicDetailResponse.json() : null;
  assert(
    "public quiz detail omits answer keys and grading explanations",
    publicDetailResponse?.status === 200 &&
      publicDetail.quiz?.questions?.length > 0 &&
      publicDetail.quiz.questions.every(
        (question) => !("correctIndex" in question) && !("explanation" in question)
      )
  );

  const modeResponse = await fetch(`${BASE}/api/auth/me`);
  const modeData = await modeResponse.json();
  const localMode = modeData.mode === "local";
  const studentEmail = process.env.QUIZZY_STUDENT_EMAIL || (localMode ? "rahul@example.com" : "");
  const studentPassword = process.env.QUIZZY_STUDENT_PASSWORD || (localMode ? "student123" : "");
  const adminEmail = process.env.QUIZZY_ADMIN_EMAIL || (localMode ? "admin@quizmania.com" : "");
  const adminPassword = process.env.QUIZZY_ADMIN_PASSWORD || (localMode ? "admin123" : "");
  if (studentEmail && studentPassword && adminEmail && adminPassword) {
    const student = await login(studentEmail, studentPassword);
    const admin = await login(adminEmail, adminPassword);
    assert("configured student and admin accounts authenticate", student.status === 200 && admin.status === 200);

    if (student.status === 200 && admin.status === 200) {
      const studentCreate = await fetch(`${BASE}/api/quizzes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: student.cookie,
        },
        body: JSON.stringify({}),
      });
      assert("learners cannot create quizzes", studentCreate.status === 403);

      const detailResponse = quizId
        ? await fetch(`${BASE}/api/quizzes/${quizId}`, { headers: { Cookie: admin.cookie } })
        : null;
      const detail = detailResponse ? await detailResponse.json() : null;
      assert(
        "admin retains access to answer keys for quiz management",
        detailResponse?.status === 200 &&
          detail.quiz?.questions?.some((question) => "correctIndex" in question)
      );

      const studentDetail = quizId
        ? await fetch(`${BASE}/api/quizzes/${quizId}`, { headers: { Cookie: student.cookie } })
        : null;
      const studentQuiz = studentDetail ? await studentDetail.json() : null;
      const startResponse = quizId
        ? await fetch(`${BASE}/api/quizzes/${quizId}/start`, {
            method: "POST",
            headers: { Cookie: student.cookie, "Content-Type": "application/json" },
            body: JSON.stringify({}),
          })
        : null;
      const startData = startResponse ? await startResponse.json() : null;
      assert(
        "authenticated learner receives a signed quiz session",
        startResponse?.status === 200 && typeof startData?.sessionToken === "string"
      );

      const incompleteAttempt = quizId && studentQuiz?.quiz?.questions && startData?.sessionToken
        ? await fetch(`${BASE}/api/quizzes/${quizId}/attempt`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Cookie: student.cookie,
            },
            body: JSON.stringify({
              attemptSessionToken: startData.sessionToken,
              userAnswers: [],
            }),
          })
        : null;
      assert("incomplete attempt answers are rejected", incompleteAttempt?.status === 400);

      const submissionPayload = quizId && studentQuiz?.quiz?.questions && startData?.sessionToken
        ? {
            userId: admin.user.id,
            attemptSessionToken: startData.sessionToken,
            userAnswers: studentQuiz.quiz.questions.map((question) => ({
              questionId: question.id,
              selectedIndex: null,
            })),
          }
        : null;
      const spoofedAttemptResponse = submissionPayload
        ? await fetch(`${BASE}/api/quizzes/${quizId}/attempt`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Cookie: student.cookie,
            },
            body: JSON.stringify(submissionPayload),
          })
        : null;
      const spoofedAttempt = spoofedAttemptResponse
        ? await spoofedAttemptResponse.json()
        : null;
      assert(
        "attempt ownership is derived from the authenticated session",
        spoofedAttemptResponse?.status === 201 &&
          spoofedAttempt.attempt?.userId === student.user.id
      );

      const replayedAttemptResponse = submissionPayload
        ? await fetch(`${BASE}/api/quizzes/${quizId}/attempt`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Cookie: student.cookie,
            },
            body: JSON.stringify(submissionPayload),
          })
        : null;
      const replayedAttempt = replayedAttemptResponse
        ? await replayedAttemptResponse.json()
        : null;
      assert(
        "resubmitting the same quiz session returns the original attempt",
        replayedAttemptResponse?.status === 201 &&
          replayedAttempt?.attemptId === spoofedAttempt?.attemptId
      );

      const otherStudentEmail =
        process.env.QUIZZY_OTHER_STUDENT_EMAIL || (localMode ? "priya@example.com" : "");
      const otherStudentPassword =
        process.env.QUIZZY_OTHER_STUDENT_PASSWORD || (localMode ? "student123" : "");
      if (otherStudentEmail && otherStudentPassword && spoofedAttempt?.attemptId) {
        const otherStudent = await login(otherStudentEmail, otherStudentPassword);
        const otherCertificate = await fetch(`${BASE}/api/certificates`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: otherStudent.cookie,
          },
          body: JSON.stringify({ attemptId: spoofedAttempt.attemptId }),
        });
        assert("certificate issuance requires attempt ownership", otherCertificate.status === 403);
      }
    }
  } else {
    console.log("SKIP role-specific checks (set QUIZZY_STUDENT_* and QUIZZY_ADMIN_* credentials to enable).");
  }

  console.log(`\nSECURITY HARDENING: ${passed}/${total} passed`);
  if (passed !== total) process.exitCode = 1;
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
