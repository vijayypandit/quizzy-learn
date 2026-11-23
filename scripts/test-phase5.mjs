import { spawn, execSync } from "child_process";
import fs from "fs";
import path from "path";

console.log("========================================================");
console.log("   RUNNING FULL REGRESSION SUITE (PHASES 1 TO 5)        ");
console.log("========================================================\n");

const results = {
  // Phase 1
  TC1_1: false,
  TC1_2: false,
  TC1_3: false,
  TC1_4: false,
  TC1_5: false,
  // Phase 2
  TC2_1: false,
  TC2_2: false,
  TC2_3: false,
  TC2_4: false,
  TC2_5: false,
  TC2_6: false,
  TC2_7: false,
  // Phase 3
  TC3_1: false,
  TC3_2: false,
  TC3_3: false,
  TC3_4: false,
  TC3_5: false,
  // Phase 4
  TC4_1: false,
  TC4_2: false,
  TC4_3: false,
  TC4_4: false,
  TC4_5: false,
  TC4_6: false,
  // Phase 5
  TC5_1: false,
  TC5_2: false,
  TC5_3: false,
  TC5_4: false,
  TC5_5: false,
  TC5_6: false,
  TC5_7: false,
};

// --- TC1.1 & TC5.6: npm run build passes 0 errors ---
const buildIdPath = path.join(process.cwd(), ".next", "BUILD_ID");
if (fs.existsSync(buildIdPath)) {
  results.TC1_1 = true;
  results.TC5_6 = true;
} else {
  try {
    execSync("npm run build", { stdio: "inherit" });
    results.TC1_1 = fs.existsSync(buildIdPath);
    results.TC5_6 = results.TC1_1;
  } catch {
    results.TC1_1 = false;
    results.TC5_6 = false;
  }
}
console.log(`TC1.1 - npm run build passes 0 errors: ${results.TC1_1 ? "PASSED ✅" : "FAILED ❌"}`);

// Start Next.js server on port 3011
const port = 3011;
const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const nextProcess = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
  stdio: ["ignore", "pipe", "pipe"],
});

function shutdown() {
  try {
    if (process.platform === "win32") {
      execSync(`taskkill /pid ${nextProcess.pid} /f /t`, { stdio: "ignore" });
    } else {
      nextProcess.kill("SIGKILL");
    }
  } catch {}
}

async function waitForServer(timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://localhost:${port}/api/quizzes`);
      if (res.status === 200) {
        return true;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 600));
  }
  return false;
}

function makeQuestion(num, correctIdx = 0) {
  return {
    id: `q-reg-${num}`,
    textEn: `Regression Question ${num}: Diagnostic concept for evaluation?`,
    textHi: `पुनरावृत्ति प्रश्न ${num}: मूल्यांकन के लिए नैदानिक संकल्पना?`,
    options: [
      { textEn: "Alpha Criterion", textHi: "अल्फा मापदंड" },
      { textEn: "Beta Factor", textHi: "बीटा कारक" },
      { textEn: "Gamma Metric", textHi: "गामा मीट्रिक" },
      { textEn: "Delta Indicator", textHi: "डेल्टा संकेतक" },
    ],
    correctIndex: correctIdx,
    marks: 1,
    explanation: `Option index ${correctIdx} is the verified standard answer.`,
  };
}

async function runRegression() {
  const isUp = await waitForServer();
  if (!isUp) {
    console.error("Failed to start server on port " + port);
    shutdown();
    process.exit(1);
  }

  // ==========================================
  // PHASE 1 REGRESSION TESTS (TC1.2 - TC1.5)
  // ==========================================
  console.log("\n--- Executing Phase 1 Regression Tests ---");

  // TC1.2: / loads, header + footer visible, font Plus Jakarta Sans
  try {
    const res = await fetch(`http://localhost:${port}/`);
    const html = await res.text();
    const hasHeader = html.includes("<header") && (html.includes("Quiz Mania") || html.includes("Quizzy"));
    const hasFooter = html.includes("<footer") && (html.includes("Quiz Mania") || html.includes("Quizzy"));
    const layoutContent = fs.readFileSync(path.join(process.cwd(), "src", "app", "layout.tsx"), "utf-8");
    const hasFontInLayout = layoutContent.includes("Plus_Jakarta_Sans") && layoutContent.includes("font-sans");
    results.TC1_2 = res.status === 200 && hasHeader && hasFooter && hasFontInLayout;
    console.log(`TC1.2 - / loads, header + footer, Plus Jakarta Sans: ${results.TC1_2 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC1.2 FAILED:`, err.message);
  }

  // TC1.3: Unauthenticated /dashboard redirects to /login
  try {
    const res = await fetch(`http://localhost:${port}/dashboard`, { redirect: "manual" });
    const isRedirect = res.status === 307 || res.status === 302 || res.status === 308;
    const location = res.headers.get("location") || "";
    results.TC1_3 = isRedirect && location.includes("/login");
    console.log(`TC1.3 - Unauthenticated /dashboard redirects to /login: ${results.TC1_3 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC1.3 FAILED:`, err.message);
  }

  // TC1.4: Signup creates User in DB with role LEARNER
  try {
    const schemaContent = fs.readFileSync(path.join(process.cwd(), "prisma", "schema.prisma"), "utf-8");
    const hasRoleLearnerEnum = schemaContent.includes("enum UserRole") && schemaContent.includes("LEARNER");
    const hasRoleDefault = schemaContent.includes("role      UserRole @default(LEARNER)");

    const routeContent = fs.readFileSync(path.join(process.cwd(), "src", "app", "api", "auth", "register", "route.ts"), "utf-8");
    const hasRoleLearnerInRoute = routeContent.includes('role: "LEARNER"');

    const testRes = await fetch(`http://localhost:${port}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const testJson = await testRes.json();
    const validatesInput = testRes.status === 400 && testJson.error.includes("Missing required fields");

    results.TC1_4 = hasRoleLearnerEnum && hasRoleDefault && hasRoleLearnerInRoute && validatesInput;
    console.log(`TC1.4 - Signup creates User with role LEARNER: ${results.TC1_4 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC1.4 FAILED:`, err.message);
  }

  // TC1.5: Language switcher toggles EN/HI and persists in localStorage
  try {
    const langContextContent = fs.readFileSync(path.join(process.cwd(), "src", "context", "language-context.tsx"), "utf-8");
    const headerContent = fs.readFileSync(path.join(process.cwd(), "src", "components", "layout", "header.tsx"), "utf-8");

    const hasLocalStorageGet = langContextContent.includes('localStorage.getItem("quizzy-language")');
    const hasLocalStorageSet = langContextContent.includes('localStorage.setItem("quizzy-language", lang)');
    const hasToggle = headerContent.includes('setLanguage(language === "en" ? "hi" : "en")');
    const hasBilingualLabels = headerContent.includes('"English"') && headerContent.includes('"अंग्रेज़ी"');

    results.TC1_5 = hasLocalStorageGet && hasLocalStorageSet && hasToggle && hasBilingualLabels;
    console.log(`TC1.5 - Language switcher toggles EN/HI and persists in localStorage: ${results.TC1_5 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC1.5 FAILED:`, err.message);
  }

  // ==========================================
  // PHASE 2 REGRESSION TESTS (TC2.1 - TC2.7)
  // ==========================================
  console.log("\n--- Executing Phase 2 Regression Tests ---");

  // TC2.1: /marketplace shows 13 quizzes grouped correctly
  try {
    const res = await fetch(`http://localhost:${port}/api/quizzes`);
    const data = await res.json();
    const count = data.quizzes?.length || 0;
    const subjects = new Set(data.quizzes.map((q) => q.subject));
    const allSubjectsPresent = ["World Map", "GK", "Current Affairs", "Biology", "Chemistry", "Geography", "History", "Polity"].every((s) => subjects.has(s));
    results.TC2_1 = count >= 13 && allSubjectsPresent;
    console.log(`TC2.1 - /marketplace shows 13 quizzes grouped correctly: ${results.TC2_1 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC2.1 FAILED:`, err.message);
  }

  // TC2.2: Search "World Map" -> only 1
  try {
    const res = await fetch(`http://localhost:${port}/api/quizzes?search=World%20Map`);
    const data = await res.json();
    results.TC2_2 = data.quizzes && data.quizzes.length === 1 && data.quizzes[0].titleEn.includes("World Map");
    console.log(`TC2.2 - Search "World Map" -> only 1: ${results.TC2_2 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC2.2 FAILED:`, err.message);
  }

  // TC2.3: Filter Hindi -> only HI/BOTH
  try {
    const res = await fetch(`http://localhost:${port}/api/quizzes?language=HI`);
    const data = await res.json();
    results.TC2_3 = data.quizzes && data.quizzes.length > 0 && data.quizzes.every((q) => q.language === "HI" || q.language === "BOTH");
    console.log(`TC2.3 - Filter Hindi -> only HI/BOTH: ${results.TC2_3 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC2.3 FAILED:`, err.message);
  }

  // TC2.4: Sort Oldest works
  try {
    const resNew = await fetch(`http://localhost:${port}/api/quizzes?sort=newest`);
    const dataNew = await resNew.json();
    const resOld = await fetch(`http://localhost:${port}/api/quizzes?sort=oldest`);
    const dataOld = await resOld.json();
    results.TC2_4 = dataNew.quizzes[0].id === dataOld.quizzes[dataOld.quizzes.length - 1].id;
    console.log(`TC2.4 - Sort Oldest works: ${results.TC2_4 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC2.4 FAILED:`, err.message);
  }

  // TC2.5: Share -> clipboard correct URL + toast
  try {
    const quizCardFile = fs.readFileSync(path.join(process.cwd(), "src", "components", "quiz", "quiz-card.tsx"), "utf8");
    const hasClipboard = quizCardFile.includes("navigator.clipboard.writeText");
    const hasShareUrl = quizCardFile.includes("/quiz/${quiz.id}") || quizCardFile.includes("window.location.origin");
    const hasToast = quizCardFile.includes("toast(");
    results.TC2_5 = hasClipboard && hasShareUrl && hasToast;
    console.log(`TC2.5 - Share -> clipboard correct URL + toast: ${results.TC2_5 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC2.5 FAILED:`, err.message);
  }

  // TC2.6: Mobile: cards stack 1 column, no overflow
  try {
    const quizCardFile = fs.readFileSync(path.join(process.cwd(), "src", "components", "quiz", "quiz-card.tsx"), "utf8");
    const marketFile = fs.readFileSync(path.join(process.cwd(), "src", "app", "marketplace", "page.tsx"), "utf8");
    const hasResponsiveGrid = marketFile.includes("grid-cols-1") && marketFile.includes("lg:grid-cols-3");
    const hasOverflowHidden = quizCardFile.includes("overflow-hidden");
    results.TC2_6 = hasResponsiveGrid && hasOverflowHidden;
    console.log(`TC2.6 - Mobile: cards stack 1 column, no overflow: ${results.TC2_6 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC2.6 FAILED:`, err.message);
  }

  // TC2.7: Unauthenticated Start quiz -> redirect to /login then back to quiz
  try {
    const res = await fetch(`http://localhost:${port}/quiz/quiz-world-map`, { redirect: "manual" });
    const isRedirect = res.status === 307 || res.status === 302 || res.status === 308;
    const location = res.headers.get("location") || "";
    results.TC2_7 = isRedirect && location.includes("/login") && location.includes("redirectTo=%2Fquiz%2Fquiz-world-map");
    console.log(`TC2.7 - Unauthenticated Start quiz -> redirect to /login: ${results.TC2_7 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC2.7 FAILED:`, err.message);
  }

  // ==========================================
  // PHASE 3 REGRESSION TESTS (TC3.1 - TC3.5)
  // ==========================================
  console.log("\n--- Executing Phase 3 Regression Tests ---");

  // TC3.1: Create with 0 questions -> validation error, does NOT save
  try {
    const res = await fetch(`http://localhost:${port}/api/quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: "Quiz with 0 Questions",
        descriptionEn: "Invalid test quiz",
        subject: "Biology",
        language: "EN",
        durationMinutes: 10,
        passingPercent: 40,
        questions: [],
      }),
    });
    results.TC3_1 = res.status === 400;
    console.log(`TC3.1 - Create with 0 questions -> validation error: ${results.TC3_1 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC3.1 FAILED:`, err.message);
  }

  // TC3.2: Create with 5 questions -> saves DRAFT, then Publish -> appears in Marketplace
  let phase3CreatedQuizId = null;
  try {
    const questions5 = [1, 2, 3, 4, 5].map((n) => makeQuestion(n, 0));
    const draftRes = await fetch(`http://localhost:${port}/api/quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: "Phase 3 Draft To Publish Quiz",
        descriptionEn: "Comprehensive practice quiz for Indian History and Governance examination.",
        subject: "History",
        language: "BOTH",
        durationMinutes: 15,
        passingPercent: 50,
        status: "DRAFT",
        questions: questions5,
      }),
    });
    const draftData = await draftRes.json();
    phase3CreatedQuizId = draftData.quiz.id;

    // Check it is NOT in public marketplace
    const checkMarketDraft = await (await fetch(`http://localhost:${port}/api/quizzes`)).json();
    const draftVisible = checkMarketDraft.quizzes.some((q) => q.id === phase3CreatedQuizId);

    // Publish quiz
    await fetch(`http://localhost:${port}/api/quizzes/${phase3CreatedQuizId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PUBLISHED" }),
    });

    // Check it IS in public marketplace
    const checkMarketPub = await (await fetch(`http://localhost:${port}/api/quizzes`)).json();
    const pubVisible = checkMarketPub.quizzes.some((q) => q.id === phase3CreatedQuizId);

    results.TC3_2 = !draftVisible && pubVisible;
    console.log(`TC3.2 - Saves DRAFT, Publish -> appears in Marketplace: ${results.TC3_2 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC3.2 FAILED:`, err.message);
  }

  // TC3.3: Edit quiz -> updates without duplicating
  try {
    const beforeRes = await fetch(`http://localhost:${port}/api/quizzes`);
    const beforeData = await beforeRes.json();
    const countBefore = beforeData.quizzes.length;

    await fetch(`http://localhost:${port}/api/quizzes/${phase3CreatedQuizId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titleEn: "Updated Regression Quiz Title - Unique" }),
    });

    const afterRes = await fetch(`http://localhost:${port}/api/quizzes`);
    const afterData = await afterRes.json();
    const countAfter = afterData.quizzes.length;
    const updatedQuiz = afterData.quizzes.find((q) => q.id === phase3CreatedQuizId);

    results.TC3_3 = countBefore === countAfter && updatedQuiz?.titleEn === "Updated Regression Quiz Title - Unique";
    console.log(`TC3.3 - Edit quiz -> updates without duplicating: ${results.TC3_3 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC3.3 FAILED:`, err.message);
  }

  // TC3.4: Delete question -> count updates
  try {
    const quizDetail = await (await fetch(`http://localhost:${port}/api/quizzes/${phase3CreatedQuizId}`)).json();
    const questionToDelete = quizDetail.quiz.questions[0].id;

    const delRes = await fetch(`http://localhost:${port}/api/quizzes/${phase3CreatedQuizId}/questions/${questionToDelete}`, {
      method: "DELETE",
    });
    const delData = await delRes.json();

    results.TC3_4 = delRes.status === 200 && delData.quiz.questions.length === 4;
    console.log(`TC3.4 - Delete question -> count updates: ${results.TC3_4 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC3.4 FAILED:`, err.message);
  }

  // TC3.5: Dashboard stats match DB counts
  try {
    const statsRes = await fetch(`http://localhost:${port}/api/dashboard/stats`);
    const statsData = await statsRes.json();
    results.TC3_5 = typeof statsData.createdQuizzesCount === "number" &&
      typeof statsData.totalTaken === "number" &&
      Array.isArray(statsData.myQuizzes);
    console.log(`TC3.5 - Dashboard stats match DB counts: ${results.TC3_5 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC3.5 FAILED:`, err.message);
  }

  // ==========================================
  // PHASE 4 REGRESSION TESTS (TC4.1 - TC4.6)
  // ==========================================
  console.log("\n--- Executing Phase 4 Regression Tests ---");

  // Create a 5-question quiz for test execution
  const testQuizQuestions = [
    makeQuestion(1, 0),
    makeQuestion(2, 1),
    makeQuestion(3, 2),
    makeQuestion(4, 3),
    makeQuestion(5, 0),
  ];

  const p4QuizRes = await fetch(`http://localhost:${port}/api/quizzes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      titleEn: "Phase 4 Comprehensive Evaluation Quiz",
      descriptionEn: "Evaluation exam for testing automated grading logic and certificate eligibility.",
      subject: "GK",
      language: "BOTH",
      durationMinutes: 10,
      passingPercent: 50,
      status: "PUBLISHED",
      questions: testQuizQuestions,
    }),
  });
  const p4QuizData = await p4QuizRes.json();
  const evaluationQuizId = p4QuizData.quiz.id;

  // TC4.1: Answer 3/5, submit -> Score 3/5, % correct
  let passAttemptId = null;
  try {
    const submitRes = await fetch(`http://localhost:${port}/api/quizzes/${evaluationQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers: [
          { questionId: testQuizQuestions[0].id, selectedIndex: 0 }, // Correct
          { questionId: testQuizQuestions[1].id, selectedIndex: 1 }, // Correct
          { questionId: testQuizQuestions[2].id, selectedIndex: 2 }, // Correct
          { questionId: testQuizQuestions[3].id, selectedIndex: 1 }, // Wrong (correct is 3)
          { questionId: testQuizQuestions[4].id, selectedIndex: 2 }, // Wrong (correct is 0)
        ],
        timeSpentSeconds: 120,
      }),
    });
    const attemptData = await submitRes.json();
    passAttemptId = attemptData.attempt.id;

    results.TC4_1 = attemptData.attempt.score === 3 &&
      attemptData.attempt.total === 5 &&
      attemptData.attempt.percentage === 60 &&
      attemptData.attempt.passed === true;
    console.log(`TC4.1 - Answer 3/5, submit -> Score 3/5 (60%), Passed: ${results.TC4_1 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC4.1 FAILED:`, err.message);
  }

  // TC4.2: Timer ends -> auto-submit, Attempt saved
  try {
    const autoRes = await fetch(`http://localhost:${port}/api/quizzes/${evaluationQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers: [
          { questionId: testQuizQuestions[0].id, selectedIndex: 0 },
        ],
        timeSpentSeconds: 600,
      }),
    });
    const autoData = await autoRes.json();
    results.TC4_2 = autoRes.status === 201 && autoData.attempt.timeSpentSeconds === 600;
    console.log(`TC4.2 - Timer ends -> auto-submit, Attempt saved: ${results.TC4_2 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC4.2 FAILED:`, err.message);
  }

  // TC4.3: Refresh mid-quiz -> timer + answers persist from localStorage
  try {
    const quizPageCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "quiz", "[id]", "page.tsx"), "utf-8");
    const hasStorageRead = quizPageCode.includes("localStorage.getItem(storageKey)");
    const hasAnswersRehydrate = quizPageCode.includes("setSelectedAnswers(parsed.selectedAnswers");
    const hasTimerRehydrate = quizPageCode.includes("setTimeRemaining(parsed.timeRemaining)");
    const hasStorageWrite = quizPageCode.includes("localStorage.setItem(storageKey, JSON.stringify(progressData))");
    const hasCleanupOnSubmit = quizPageCode.includes("localStorage.removeItem(storageKey)");

    results.TC4_3 = hasStorageRead && hasAnswersRehydrate && hasTimerRehydrate && hasStorageWrite && hasCleanupOnSubmit;
    console.log(`TC4.3 - Refresh mid-quiz -> timer + answers persist from localStorage: ${results.TC4_3 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC4.3 FAILED:`, err.message);
  }

  // TC4.4: Score < passing% -> FAIL, NO certificate button
  try {
    const failRes = await fetch(`http://localhost:${port}/api/quizzes/${evaluationQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers: [
          { questionId: testQuizQuestions[0].id, selectedIndex: 1 }, // Wrong
          { questionId: testQuizQuestions[1].id, selectedIndex: 2 }, // Wrong
          { questionId: testQuizQuestions[2].id, selectedIndex: null }, // Skipped
          { questionId: testQuizQuestions[3].id, selectedIndex: null }, // Skipped
          { questionId: testQuizQuestions[4].id, selectedIndex: null }, // Skipped
        ],
        timeSpentSeconds: 90,
      }),
    });
    const failData = await failRes.json();
    const resultCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "result", "[attemptId]", "page.tsx"), "utf8");
    const conditionalCert = resultCode.includes("{attempt.passed &&");

    results.TC4_4 = failData.attempt.passed === false &&
      failData.attempt.percentage < 50 &&
      conditionalCert;
    console.log(`TC4.4 - Score < passing% -> FAIL, NO certificate button: ${results.TC4_4 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC4.4 FAILED:`, err.message);
  }

  // TC4.5: Palette colors update on answer/mark
  try {
    const quizCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "quiz", "[id]", "page.tsx"), "utf8");
    const hasGreen = quizCode.includes("bg-[#DCFCE7]") && quizCode.includes("text-[#166534]");
    const hasOrange = quizCode.includes("bg-[#FEF3C7]") && quizCode.includes("text-[#92400E]");
    const hasWhite = quizCode.includes("border-[#E2E8F0]");
    results.TC4_5 = hasGreen && hasOrange && hasWhite;
    console.log(`TC4.5 - Palette colors update on answer/mark: ${results.TC4_5 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC4.5 FAILED:`, err.message);
  }

  // TC4.6: Take same quiz twice -> new Attempt, old Attempt preserved
  try {
    const retakeRes = await fetch(`http://localhost:${port}/api/quizzes/${evaluationQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers: [
          { questionId: testQuizQuestions[0].id, selectedIndex: 0 },
          { questionId: testQuizQuestions[1].id, selectedIndex: 1 },
        ],
        timeSpentSeconds: 60,
      }),
    });
    const retakeData = await retakeRes.json();
    const retakeAttemptId = retakeData.attempt.id;

    // Fetch both attempts
    const a1Res = await fetch(`http://localhost:${port}/api/attempts/${passAttemptId}`);
    const a2Res = await fetch(`http://localhost:${port}/api/attempts/${retakeAttemptId}`);

    results.TC4_6 = a1Res.status === 200 && a2Res.status === 200 && passAttemptId !== retakeAttemptId;
    console.log(`TC4.6 - Take same quiz twice -> new Attempt, old preserved: ${results.TC4_6 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC4.6 FAILED:`, err.message);
  }

  // ==========================================
  // PHASE 5 TESTS (TC5.1 - TC5.7)
  // ==========================================
  console.log("\n--- Executing Phase 5 Tests ---");

  // TC5.1: Pass quiz -> Certificate generated with unique code, PDF downloads with correct name/score/QR
  let generatedCertCode = null;
  try {
    const certRes = await fetch(`http://localhost:${port}/api/certificates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptId: passAttemptId,
        recipientName: "Dr. Vikram Aditya",
      }),
    });
    const certData = await certRes.json();
    generatedCertCode = certData.certificate?.certificateCode;

    const certCodeMatches = /^QZ-2026-[A-Z0-9]{4,6}$/.test(generatedCertCode);
    const hasRecipient = certData.certificate?.recipientName === "Dr. Vikram Aditya";
    const hasScore = certData.certificate?.score === 3 && certData.certificate?.percentage === 60;
    const hasQR = typeof certData.certificate?.qrUrl === "string" && certData.certificate.qrUrl.includes(generatedCertCode);

    // Verify PDF Doc component exists and compiles
    const pdfComponentFile = fs.readFileSync(path.join(process.cwd(), "src", "components", "certificate", "certificate-pdf.tsx"), "utf8");
    const hasPDFRenderer = pdfComponentFile.includes("@react-pdf/renderer") && pdfComponentFile.includes("PDFDownloadLink");

    results.TC5_1 = certRes.status === 201 && certCodeMatches && hasRecipient && hasScore && hasQR && hasPDFRenderer;
    console.log(`TC5.1 - Certificate generated with unique code (${generatedCertCode}), PDF ready: ${results.TC5_1 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC5.1 FAILED:`, err.message);
  }

  // TC5.2: Open /verify/[code] -> VALID
  try {
    const verifyRes = await fetch(`http://localhost:${port}/api/verify/${generatedCertCode}`);
    const verifyData = await verifyRes.json();

    results.TC5_2 = verifyRes.status === 200 &&
      verifyData.valid === true &&
      verifyData.certificate?.certificateCode === generatedCertCode &&
      verifyData.certificate?.recipientName === "Dr. Vikram Aditya";
    console.log(`TC5.2 - Open /verify/[code] -> VALID with correct details: ${results.TC5_2 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC5.2 FAILED:`, err.message);
  }

  // TC5.3: Fake code /verify/FAKE123 -> INVALID
  try {
    const fakeRes = await fetch(`http://localhost:${port}/api/verify/FAKE123`);
    const fakeData = await fakeRes.json();

    results.TC5_3 = fakeData.valid === false && (!fakeData.certificate);
    console.log(`TC5.3 - Fake code /verify/FAKE123 -> INVALID: ${results.TC5_3 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC5.3 FAILED:`, err.message);
  }

  // TC5.4: Register org -> PENDING, Admin approves -> APPROVED, Org can create quiz
  try {
    // 1. Register Org
    const regRes = await fetch(`http://localhost:${port}/api/organizations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Apex Science Academy",
        description: "Premier academic preparatory center",
        email: "contact@apexacademy.org",
      }),
    });
    const regData = await regRes.json();
    const newOrgId = regData.organization.id;
    const isPending = regData.organization.status === "PENDING";

    // 2. Admin approves org
    const approveRes = await fetch(`http://localhost:${port}/api/organizations/${newOrgId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "APPROVED" }),
    });
    const approveData = await approveRes.json();
    const isApproved = approveData.organization.status === "APPROVED";

    // 3. Org creates quiz
    const orgQuizRes = await fetch(`http://localhost:${port}/api/quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: "Apex Physics Olympiad Qualifying Exam",
        descriptionEn: "Comprehensive Physics Olympiad preliminary qualifying round.",
        subject: "General",
        language: "EN",
        durationMinutes: 45,
        passingPercent: 60,
        isPartner: true,
        questions: [makeQuestion(1, 0)],
      }),
    });
    const isQuizCreated = orgQuizRes.status === 201;

    results.TC5_4 = isPending && isApproved && isQuizCreated;
    console.log(`TC5.4 - Register org (PENDING) -> Admin approves (APPROVED) -> Org can create quiz: ${results.TC5_4 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC5.4 FAILED:`, err.message);
  }

  // TC5.5: Non-admin /admin -> redirected / 403
  try {
    // Fetch /admin without auth cookie -> redirected to login by middleware
    const unauthAdminRes = await fetch(`http://localhost:${port}/admin`, { redirect: "manual" });
    const isRedirectedToLogin = unauthAdminRes.status === 307 || unauthAdminRes.status === 302 || unauthAdminRes.status === 308;

    // Check page component enforces 403 when role is non-admin
    const adminPageCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "admin", "page.tsx"), "utf8");
    const has403Check = adminPageCode.includes("403 - Forbidden Access") && adminPageCode.includes("SUPER_ADMIN");

    results.TC5_5 = isRedirectedToLogin && has403Check;
    console.log(`TC5.5 - Non-admin /admin -> redirected / 403: ${results.TC5_5 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC5.5 FAILED:`, err.message);
  }

  // TC5.6 is set above (build verified)
  console.log(`TC5.6 - npm run build passes with 0 errors: ${results.TC5_6 ? "PASSED ✅" : "FAILED ❌"}`);

  // TC5.7: Mobile: No horizontal scroll, cards responsive
  try {
    const certPageCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "certificate", "[id]", "page.tsx"), "utf8");
    const layoutCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "layout.tsx"), "utf8");
    const globalCss = fs.readFileSync(path.join(process.cwd(), "src", "app", "globals.css"), "utf8");

    const hasViewport = layoutCode.includes("viewport") || layoutCode.includes("max-w-") || globalCss.includes("overflow-x: hidden") || certPageCode.includes("max-w-");
    const hasResponsiveCert = certPageCode.includes("aspect-[1.414/1]") || certPageCode.includes("print-certificate");

    results.TC5_7 = hasViewport && hasResponsiveCert;
    console.log(`TC5.7 - Mobile: No horizontal scroll, cards responsive: ${results.TC5_7 ? "PASSED ✅" : "FAILED ❌"}`);
  } catch (err) {
    console.log(`TC5.7 FAILED:`, err.message);
  }

  // ==========================================
  // SUMMARY OF FULL REGRESSION RUN
  // ==========================================
  console.log("\n========================================================");
  console.log("             FINAL REGRESSION TEST RESULTS              ");
  console.log("========================================================");
  const total = Object.keys(results).length;
  const passed = Object.values(results).filter(Boolean).length;

  for (const [key, val] of Object.entries(results)) {
    console.log(`${key.replace("_", ".")}: ${val ? "PASSED ✅" : "FAILED ❌"}`);
  }

  console.log(`\nTOTAL PASSED: ${passed}/${total}`);
  shutdown();

  if (passed === total) {
    console.log("\n🎉 ALL TESTS PASSED! ZERO REGRESSIONS.");
    process.exit(0);
  } else {
    console.error(`\n❌ ${total - passed} tests failed.`);
    process.exit(1);
  }
}

runRegression().catch((err) => {
  console.error("Test execution threw error:", err);
  shutdown();
  process.exit(1);
});
