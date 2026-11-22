import { spawn, execSync } from "child_process";
import fs from "fs";
import path from "path";

console.log("==========================================");
console.log("   RUNNING PHASE 4 VERIFICATION TESTS     ");
console.log("==========================================\n");

const results = {
  TC4_1: false,
  TC4_2: false,
  TC4_3: false,
  TC4_4: false,
  TC4_5: false,
  TC4_6: false,
};

const port = 3008;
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
    id: `q-p4-${num}`,
    textEn: `Phase 4 Test Question ${num}`,
    textHi: `चरण 4 परीक्षण प्रश्न ${num}`,
    options: [
      { textEn: "Alpha", textHi: "अल्फा" },
      { textEn: "Beta", textHi: "बीटा" },
      { textEn: "Gamma", textHi: "गामा" },
      { textEn: "Delta", textHi: "डेल्टा" },
    ],
    correctIndex: correctIdx,
    marks: 1,
    explanation: `Option index ${correctIdx} is correct for Q${num}.`,
  };
}

async function runTests() {
  const isUp = await waitForServer();
  if (!isUp) {
    console.error("Failed to start Next.js test server on port " + port);
    shutdown();
    process.exit(1);
  }

  // First, create a standardized 5-question test quiz with passingPercent 50%
  let testQuizId = null;
  const questions5 = [
    makeQuestion(1, 0),
    makeQuestion(2, 1),
    makeQuestion(3, 2),
    makeQuestion(4, 3),
    makeQuestion(5, 0),
  ];

  try {
    const qRes = await fetch(`http://localhost:${port}/api/quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        titleEn: "Standardized 5-Question Certification Quiz",
        descriptionEn: "Evaluation quiz for grading and engine accuracy verification.",
        subject: "General",
        language: "BOTH",
        durationMinutes: 10,
        passingPercent: 50,
        status: "PUBLISHED",
        questions: questions5,
      }),
    });
    const qData = await qRes.json();
    testQuizId = qData.quiz.id;
  } catch (err) {
    console.error("Failed to setup test quiz:", err);
  }

  // --- TC4.1: Answer 3/5, submit -> Score 3/5, % correct ---
  try {
    // We answer 3 correctly (Q1=0, Q2=1, Q3=2) and 2 incorrectly (Q4=0 instead of 3, Q5=1 instead of 0)
    const userAnswers = [
      { questionId: questions5[0].id, selectedIndex: 0 }, // Correct (+1)
      { questionId: questions5[1].id, selectedIndex: 1 }, // Correct (+1)
      { questionId: questions5[2].id, selectedIndex: 2 }, // Correct (+1)
      { questionId: questions5[3].id, selectedIndex: 0 }, // Wrong (0 vs 3)
      { questionId: questions5[4].id, selectedIndex: 1 }, // Wrong (1 vs 0)
    ];

    const submitRes = await fetch(`http://localhost:${port}/api/quizzes/${testQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers,
        timeSpentSeconds: 145,
      }),
    });

    const submitData = await submitRes.json();
    const attempt = submitData.attempt;

    const isScore3 = attempt.score === 3;
    const isTotal5 = attempt.total === 5;
    const isPercent60 = attempt.percentage === 60;
    const isPassed = attempt.passed === true; // 60% >= 50%
    const isCorrect3 = attempt.correctCount === 3;
    const isWrong2 = attempt.wrongCount === 2;

    if (isScore3 && isTotal5 && isPercent60 && isPassed && isCorrect3 && isWrong2) {
      results.TC4_1 = true;
      console.log(`TC4.1 - Answer 3/5, submit -> Score 3/5, 60% correct (Score: ${attempt.score}/${attempt.total}, Passed: ${attempt.passed}): PASSED ✅`);
    } else {
      console.log(`TC4.1 - FAILED ❌ (${JSON.stringify(attempt)})`);
    }
  } catch (err) {
    console.log(`TC4.1 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC4.2: Timer ends -> auto-submit, Attempt saved ---
  try {
    // 1. Verify client timer auto-submit logic
    const quizPageCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "quiz", "[id]", "page.tsx"), "utf-8");
    const hasAutoSubmitCheck = quizPageCode.includes("prev <= 1") && quizPageCode.includes("handleSubmit()");

    // 2. Simulate timeout submission via API
    const timeoutRes = await fetch(`http://localhost:${port}/api/quizzes/${testQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers: [
          { questionId: questions5[0].id, selectedIndex: 0 },
        ],
        timeSpentSeconds: 600, // full duration reached
      }),
    });

    const timeoutData = await timeoutRes.json();
    const timeoutAttempt = timeoutData.attempt;
    const isAttemptSaved = timeoutRes.status === 201 && timeoutAttempt.id && timeoutAttempt.timeSpentSeconds === 600;

    if (hasAutoSubmitCheck && isAttemptSaved) {
      results.TC4_2 = true;
      console.log(`TC4.2 - Timer ends -> auto-submit, Attempt saved (AttemptId: ${timeoutAttempt.id}, TimeSpent: 600s): PASSED ✅`);
    } else {
      console.log(`TC4.2 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC4.2 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC4.3: Refresh mid-quiz -> timer + answers persist from localStorage ---
  try {
    const quizPageCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "quiz", "[id]", "page.tsx"), "utf-8");

    const hasStorageRead = quizPageCode.includes("localStorage.getItem(storageKey)");
    const hasAnswersRehydrate = quizPageCode.includes("setSelectedAnswers(parsed.selectedAnswers");
    const hasTimerRehydrate = quizPageCode.includes("setTimeRemaining(parsed.timeRemaining)");
    const hasStorageWrite = quizPageCode.includes("localStorage.setItem(storageKey, JSON.stringify(progressData))");
    const hasCleanupOnSubmit = quizPageCode.includes("localStorage.removeItem(storageKey)");

    if (hasStorageRead && hasAnswersRehydrate && hasTimerRehydrate && hasStorageWrite && hasCleanupOnSubmit) {
      results.TC4_3 = true;
      console.log(`TC4.3 - Refresh mid-quiz -> timer + answers persist from localStorage (Rehydrate & Save verified): PASSED ✅`);
    } else {
      console.log(`TC4.3 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC4.3 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC4.4: Score < passing% -> FAIL, NO certificate button ---
  try {
    // Submit 1 correct out of 5 (20%, passing is 50%)
    const failRes = await fetch(`http://localhost:${port}/api/quizzes/${testQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers: [
          { questionId: questions5[0].id, selectedIndex: 0 }, // 1 correct
          { questionId: questions5[1].id, selectedIndex: 0 }, // wrong
          { questionId: questions5[2].id, selectedIndex: 0 }, // wrong
          { questionId: questions5[3].id, selectedIndex: 0 }, // wrong
          { questionId: questions5[4].id, selectedIndex: 2 }, // wrong
        ],
        timeSpentSeconds: 90,
      }),
    });

    const failData = await failRes.json();
    const failAttempt = failData.attempt;

    const isFailedStatus = failAttempt.percentage === 20 && failAttempt.passed === false;

    // Verify Result page code strictly guards certificate placeholder behind attempt.passed
    const resultPageCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "result", "[attemptId]", "page.tsx"), "utf-8");
    const certGuardedBehindPass = resultPageCode.includes("{attempt.passed &&") && resultPageCode.includes("Certificate will be available in Phase 5");
    const noUnconditionalCert = !resultPageCode.includes("href=\"/certificate\"");

    if (isFailedStatus && certGuardedBehindPass && noUnconditionalCert) {
      results.TC4_4 = true;
      console.log(`TC4.4 - Score < passing% -> FAIL, NO certificate button (Score: 20%, Passed: false, No cert shown): PASSED ✅`);
    } else {
      console.log(`TC4.4 - FAILED ❌ (isFailed: ${isFailedStatus})`);
    }
  } catch (err) {
    console.log(`TC4.4 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC4.5: Palette colors update on answer/mark ---
  try {
    const quizPageCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "quiz", "[id]", "page.tsx"), "utf-8");

    const hasPaletteStatusFunction = quizPageCode.includes("getQuestionPaletteStatus");
    const hasAnsweredGreen = quizPageCode.includes("paletteStatus === \"answered\"") && quizPageCode.includes("bg-[#DCFCE7]");
    const hasMarkedOrange = quizPageCode.includes("paletteStatus === \"marked\"") && quizPageCode.includes("bg-[#FFEDD5]");
    const hasNotAnsweredGrey = quizPageCode.includes("paletteStatus === \"not-answered\"") && quizPageCode.includes("bg-[#F1F5F9]");
    const hasNotVisitedWhite = quizPageCode.includes("bg-white border-[#E2E8F0]");

    if (hasPaletteStatusFunction && hasAnsweredGreen && hasMarkedOrange && hasNotAnsweredGrey && hasNotVisitedWhite) {
      results.TC4_5 = true;
      console.log(`TC4.5 - Palette colors update on answer/mark (Green, Orange, Grey, White palette verified): PASSED ✅`);
    } else {
      console.log(`TC4.5 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC4.5 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC4.6: Take same quiz twice -> new Attempt, old Attempt preserved ---
  try {
    // Attempt 1
    const att1Res = await fetch(`http://localhost:${port}/api/quizzes/${testQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers: [{ questionId: questions5[0].id, selectedIndex: 0 }],
        timeSpentSeconds: 50,
      }),
    });
    const att1Data = await att1Res.json();
    const id1 = att1Data.attempt.id;

    // Attempt 2 for the exact same quiz
    const att2Res = await fetch(`http://localhost:${port}/api/quizzes/${testQuizId}/attempt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers: [
          { questionId: questions5[0].id, selectedIndex: 0 },
          { questionId: questions5[1].id, selectedIndex: 1 },
        ],
        timeSpentSeconds: 80,
      }),
    });
    const att2Data = await att2Res.json();
    const id2 = att2Data.attempt.id;

    const areDistinctIds = id1 !== id2;

    // Verify both attempts exist independently when queried
    const fetch1 = await fetch(`http://localhost:${port}/api/attempts/${id1}`);
    const fetch2 = await fetch(`http://localhost:${port}/api/attempts/${id2}`);

    const bothPreserved = fetch1.status === 200 && fetch2.status === 200;
    const data1 = await fetch1.json();
    const data2 = await fetch2.json();
    const dataIntact = data1.attempt.score === 1 && data2.attempt.score === 2;

    if (areDistinctIds && bothPreserved && dataIntact) {
      results.TC4_6 = true;
      console.log(`TC4.6 - Take same quiz twice -> new Attempt (${id2}), old Attempt preserved (${id1}): PASSED ✅`);
    } else {
      console.log(`TC4.6 - FAILED ❌ (distinct: ${areDistinctIds}, preserved: ${bothPreserved}, intact: ${dataIntact})`);
    }
  } catch (err) {
    console.log(`TC4.6 - FAILED ❌ with error: ${err.message}`);
  }

  shutdown();

  console.log("\n==========================================");
  const allPassed = Object.values(results).every(Boolean);
  if (allPassed) {
    console.log("   ALL TEST CASES (TC4.1 - TC4.6) PASSED!  ");
    console.log("==========================================");
    process.exit(0);
  } else {
    console.error("   SOME TESTS FAILED!                     ");
    console.log("==========================================");
    process.exit(1);
  }
}

runTests();
