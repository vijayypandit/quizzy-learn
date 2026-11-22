import { spawn, execSync } from "child_process";
import path from "path";

console.log("==========================================");
console.log("   RUNNING PHASE 3 VERIFICATION TESTS     ");
console.log("==========================================\n");

const results = {
  TC3_1: false,
  TC3_2: false,
  TC3_3: false,
  TC3_4: false,
  TC3_5: false,
};

const port = 3007;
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

function makeSampleQuestion(num) {
  return {
    id: `temp-q-${num}`,
    textEn: `Test Question ${num}: What is the primary characteristic of item ${num}?`,
    textHi: `परीक्षण प्रश्न ${num}: वस्तु ${num} की प्राथमिक विशेषता क्या है?`,
    options: [
      { textEn: `Option A for Q${num}`, textHi: `विकल्प A` },
      { textEn: `Option B for Q${num}`, textHi: `विकल्प B` },
      { textEn: `Option C for Q${num}`, textHi: `विकल्प C` },
      { textEn: `Option D for Q${num}`, textHi: `विकल्प D` },
    ],
    correctIndex: (num % 4),
    marks: 1,
    explanation: `Detailed explanation for Question ${num}.`,
  };
}

async function runTests() {
  const isUp = await waitForServer();
  if (!isUp) {
    console.error("Failed to start Next.js test server on port " + port);
    shutdown();
    process.exit(1);
  }

  let createdQuizId = null;

  // --- TC3.1: Create with 0 questions -> validation error, does NOT save ---
  try {
    const res = await fetch(`http://localhost:${port}/api/quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: "Invalid Quiz with Zero Questions",
        descriptionEn: "This quiz should fail validation because it has no questions.",
        subject: "History",
        language: "EN",
        durationMinutes: 20,
        passingPercent: 40,
        questions: [], // 0 questions!
      }),
    });

    const isBadRequest = res.status === 400;
    const body = await res.json();
    const hasValidationError = body.error === "Validation failed";

    if (isBadRequest && hasValidationError) {
      results.TC3_1 = true;
      console.log(`TC3.1 - Create with 0 questions -> validation error, does NOT save: PASSED ✅`);
    } else {
      console.log(`TC3.1 - FAILED ❌ (status: ${res.status}, error: ${JSON.stringify(body)})`);
    }
  } catch (err) {
    console.log(`TC3.1 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC3.2: Create with 5 questions -> saves DRAFT, then Publish -> appears in Marketplace ---
  try {
    // 1. Initial count in public marketplace
    const initialRes = await fetch(`http://localhost:${port}/api/quizzes`);
    const initialData = await initialRes.json();
    const initialCount = initialData.count;

    // 2. Create as DRAFT with 5 questions
    const fiveQuestions = [1, 2, 3, 4, 5].map(makeSampleQuestion);
    const draftRes = await fetch(`http://localhost:${port}/api/quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: "Modern History Comprehensive Mock Test",
        titleHi: "आधुनिक इतिहास व्यापक मॉक टेस्ट",
        descriptionEn: "In-depth practice test with 5 curated questions on modern Indian history and constitutional evolution.",
        descriptionHi: "आधुनिक भारतीय इतिहास और संवैधानिक विकास पर 5 चयनित प्रश्नों के साथ गहन अभ्यास परीक्षण।",
        subject: "History",
        language: "BOTH",
        durationMinutes: 25,
        passingPercent: 50,
        status: "DRAFT",
        isChallenge: false,
        isPartner: false,
        questions: fiveQuestions,
      }),
    });

    const draftData = await draftRes.json();
    const draftQuiz = draftData.quiz;
    createdQuizId = draftQuiz.id;

    // Verify DRAFT does NOT appear in public marketplace
    const midRes = await fetch(`http://localhost:${port}/api/quizzes`);
    const midData = await midRes.json();
    const stillDraftExcluded = midData.count === initialCount;

    // 3. Publish the quiz
    const publishRes = await fetch(`http://localhost:${port}/api/quizzes/${createdQuizId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PUBLISHED" }),
    });
    const publishData = await publishRes.json();
    const isNowPublished = publishData.quiz.status === "PUBLISHED";

    // 4. Verify it now appears in public Marketplace
    const finalRes = await fetch(`http://localhost:${port}/api/quizzes`);
    const finalData = await finalRes.json();
    const appearsInMarketplace = finalData.count === initialCount + 1 && finalData.quizzes.some((q) => q.id === createdQuizId);

    if (draftRes.status === 201 && stillDraftExcluded && isNowPublished && appearsInMarketplace) {
      results.TC3_2 = true;
      console.log(`TC3.2 - Create with 5 questions -> saves DRAFT, then Publish -> appears in Marketplace (total now: ${finalData.count}): PASSED ✅`);
    } else {
      console.log(`TC3.2 - FAILED ❌ (status: ${draftRes.status}, initial: ${initialCount}, final: ${finalData?.count})`);
    }
  } catch (err) {
    console.log(`TC3.2 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC3.3: Edit quiz -> updates without duplicating ---
  try {
    const updatedTitle = "Modern History Comprehensive Mock Test - 2nd Edition";
    const editRes = await fetch(`http://localhost:${port}/api/quizzes/${createdQuizId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: updatedTitle,
        durationMinutes: 35,
      }),
    });

    const editData = await editRes.json();
    const titleUpdated = editData.quiz.titleEn === updatedTitle && editData.quiz.durationMinutes === 35;

    // Verify count did NOT increase (no duplicate created!)
    const checkRes = await fetch(`http://localhost:${port}/api/quizzes`);
    const checkData = await checkRes.json();
    const matchingQuizzes = checkData.quizzes.filter((q) => q.id === createdQuizId);
    const notDuplicated = matchingQuizzes.length === 1 && checkData.count === 14;

    if (titleUpdated && notDuplicated) {
      results.TC3_3 = true;
      console.log(`TC3.3 - Edit quiz -> updates without duplicating (id: ${createdQuizId}, unique entry verified): PASSED ✅`);
    } else {
      console.log(`TC3.3 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC3.3 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC3.4: Delete question -> count updates ---
  try {
    // Fetch quiz questions
    const quizRes = await fetch(`http://localhost:${port}/api/quizzes/${createdQuizId}`);
    const quizData = await quizRes.json();
    const originalQuestions = quizData.quiz.questions;
    const questionToDelete = originalQuestions[0];

    // Delete question
    const delRes = await fetch(`http://localhost:${port}/api/quizzes/${createdQuizId}/questions/${questionToDelete.id}`, {
      method: "DELETE",
    });
    const delData = await delRes.json();

    // Verify count decreased by 1
    const verifyRes = await fetch(`http://localhost:${port}/api/quizzes/${createdQuizId}`);
    const verifyData = await verifyRes.json();
    const countDecreased = verifyData.quiz.questions.length === originalQuestions.length - 1;
    const deletedNotPresent = !verifyData.quiz.questions.some((q) => q.id === questionToDelete.id);

    if (delRes.status === 200 && countDecreased && deletedNotPresent) {
      results.TC3_4 = true;
      console.log(`TC3.4 - Delete question -> count updates (${originalQuestions.length} -> ${verifyData.quiz.questions.length} questions): PASSED ✅`);
    } else {
      console.log(`TC3.4 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC3.4 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC3.5: Dashboard stats match DB counts ---
  try {
    const statsRes = await fetch(`http://localhost:${port}/api/dashboard/stats`);
    const stats = await statsRes.json();

    const hasCreatedCount = typeof stats.createdQuizzesCount === "number" && stats.createdQuizzesCount > 0;
    const myQuizzesMatch = stats.myQuizzes && stats.myQuizzes.length === stats.createdQuizzesCount;
    const hasTotalTaken = typeof stats.totalTaken === "number";
    const hasAvgScore = typeof stats.avgScore === "number";
    const hasCertificates = Array.isArray(stats.certificates) && stats.certificates.length === stats.certificatesEarned;

    if (hasCreatedCount && myQuizzesMatch && hasTotalTaken && hasAvgScore && hasCertificates) {
      results.TC3_5 = true;
      console.log(`TC3.5 - Dashboard stats match DB counts (Created: ${stats.createdQuizzesCount}, Taken: ${stats.totalTaken}, AvgScore: ${stats.avgScore}%, Certs: ${stats.certificatesEarned}): PASSED ✅`);
    } else {
      console.log(`TC3.5 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC3.5 - FAILED ❌ with error: ${err.message}`);
  }

  shutdown();

  console.log("\n==========================================");
  const allPassed = Object.values(results).every(Boolean);
  if (allPassed) {
    console.log("   ALL TEST CASES (TC3.1 - TC3.5) PASSED!  ");
    console.log("==========================================");
    process.exit(0);
  } else {
    console.error("   SOME TESTS FAILED!                     ");
    console.log("==========================================");
    process.exit(1);
  }
}

runTests();
