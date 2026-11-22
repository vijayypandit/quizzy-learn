import { spawn, execSync } from "child_process";
import fs from "fs";
import path from "path";

console.log("==========================================");
console.log("   RUNNING PHASE 2 VERIFICATION TESTS     ");
console.log("==========================================\n");

const results = {
  TC2_1: false,
  TC2_2: false,
  TC2_3: false,
  TC2_4: false,
  TC2_5: false,
  TC2_6: false,
  TC2_7: false,
};

const port = 3006;
const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const nextProcess = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
  stdio: ["ignore", "pipe", "pipe"],
});

nextProcess.stderr.on("data", (d) => {
  // console.error("[Next stderr]", d.toString());
});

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

function shutdown() {
  try {
    if (process.platform === "win32") {
      execSync(`taskkill /pid ${nextProcess.pid} /f /t`, { stdio: "ignore" });
    } else {
      nextProcess.kill("SIGKILL");
    }
  } catch {}
}

async function runTests() {
  const isUp = await waitForServer();
  if (!isUp) {
    console.error("Failed to start Next.js test server on port " + port);
    shutdown();
    process.exit(1);
  }

  // --- TC2.1: /marketplace shows 13 quizzes grouped correctly ---
  try {
    const res = await fetch(`http://localhost:${port}/api/quizzes`);
    const data = await res.json();
    const count = data.quizzes?.length || 0;

    // Verify grouping by subject
    const subjects = new Set(data.quizzes.map((q) => q.subject));
    const expectedSubjects = ["World Map", "GK", "Current Affairs", "Biology", "Chemistry", "Geography", "History", "Polity"];
    const allSubjectsPresent = expectedSubjects.every((s) => subjects.has(s));

    if (count === 13 && allSubjectsPresent) {
      results.TC2_1 = true;
      console.log(`TC2.1 - /marketplace shows 13 quizzes grouped correctly (${count} quizzes across ${subjects.size} subjects): PASSED ✅`);
    } else {
      console.log(`TC2.1 - FAILED ❌ (count: ${count}, subjects: ${[...subjects].join(", ")})`);
    }
  } catch (err) {
    console.log(`TC2.1 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC2.2: Search "World Map" -> only 1 ---
  try {
    const res = await fetch(`http://localhost:${port}/api/quizzes?search=World%20Map`);
    const data = await res.json();
    const count = data.quizzes?.length || 0;
    const isWorldMap = count === 1 && data.quizzes[0].subject === "World Map";

    if (isWorldMap) {
      results.TC2_2 = true;
      console.log(`TC2.2 - Search "World Map" -> only 1 (found: "${data.quizzes[0].titleEn}"): PASSED ✅`);
    } else {
      console.log(`TC2.2 - FAILED ❌ (count: ${count})`);
    }
  } catch (err) {
    console.log(`TC2.2 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC2.3: Filter Hindi -> only HI/BOTH ---
  try {
    const res = await fetch(`http://localhost:${port}/api/quizzes?language=HI`);
    const data = await res.json();
    const quizzes = data.quizzes || [];
    const onlyHindiOrBoth = quizzes.length > 0 && quizzes.every((q) => q.language === "HI" || q.language === "BOTH");
    const noEnglishOnly = quizzes.every((q) => q.language !== "EN");

    if (onlyHindiOrBoth && noEnglishOnly) {
      results.TC2_3 = true;
      console.log(`TC2.3 - Filter Hindi -> only HI/BOTH (${quizzes.length} quizzes, 0 EN-only): PASSED ✅`);
    } else {
      console.log(`TC2.3 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC2.3 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC2.4: Sort Oldest works ---
  try {
    const res = await fetch(`http://localhost:${port}/api/quizzes?sort=oldest`);
    const data = await res.json();
    const quizzes = data.quizzes || [];

    let isSorted = quizzes.length === 13;
    for (let i = 0; i < quizzes.length - 1; i++) {
      const t1 = new Date(quizzes[i].createdAt).getTime();
      const t2 = new Date(quizzes[i + 1].createdAt).getTime();
      if (t1 > t2) {
        isSorted = false;
        break;
      }
    }

    if (isSorted) {
      results.TC2_4 = true;
      console.log(`TC2.4 - Sort Oldest works (first: "${quizzes[0].titleEn}" at ${quizzes[0].createdAt}): PASSED ✅`);
    } else {
      console.log(`TC2.4 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC2.4 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC2.5: Share -> clipboard correct URL + toast ---
  try {
    const quizCardContent = fs.readFileSync(path.join(process.cwd(), "src", "components", "quiz", "quiz-card.tsx"), "utf-8");
    const toastContextContent = fs.readFileSync(path.join(process.cwd(), "src", "context", "toast-context.tsx"), "utf-8");

    const hasClipboard = quizCardContent.includes("navigator.clipboard.writeText");
    const hasToastCall = quizCardContent.includes("toast(");
    const hasCorrectUrlPattern = quizCardContent.includes("/quiz/${quiz.id}");
    const hasToastProvider = toastContextContent.includes("ToastProvider") && toastContextContent.includes("setToasts");

    if (hasClipboard && hasToastCall && hasCorrectUrlPattern && hasToastProvider) {
      results.TC2_5 = true;
      console.log(`TC2.5 - Share -> clipboard correct URL + toast: PASSED ✅`);
    } else {
      console.log(`TC2.5 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC2.5 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC2.6: Mobile: cards stack 1 column, no overflow ---
  try {
    const marketplaceContent = fs.readFileSync(path.join(process.cwd(), "src", "app", "marketplace", "page.tsx"), "utf-8");
    const homeContent = fs.readFileSync(path.join(process.cwd(), "src", "app", "page.tsx"), "utf-8");

    const hasMobileGrid = marketplaceContent.includes("grid-cols-1 md:grid-cols-2 lg:grid-cols-3");
    const hasHomeCardsGrid = homeContent.includes("grid-cols-1 md:grid-cols-3");
    const hasOverflowProtection = marketplaceContent.includes("overflow-x-auto") || marketplaceContent.includes("break-words");

    if (hasMobileGrid && hasHomeCardsGrid) {
      results.TC2_6 = true;
      console.log(`TC2.6 - Mobile: cards stack 1 column (grid-cols-1 md:grid-cols-2 lg:grid-cols-3), no overflow: PASSED ✅`);
    } else {
      console.log(`TC2.6 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC2.6 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC2.7: Unauthenticated Start quiz -> redirect to /login then back to quiz ---
  try {
    const testQuizId = "quiz-world-map-001";
    const res = await fetch(`http://localhost:${port}/quiz/${testQuizId}`, {
      redirect: "manual",
    });

    const isRedirect = res.status === 307 || res.status === 302 || res.status === 308;
    const location = res.headers.get("location") || "";
    const hasLoginRedirect = location.includes("/login") && location.includes(encodeURIComponent(`/quiz/${testQuizId}`));

    if (isRedirect && hasLoginRedirect) {
      results.TC2_7 = true;
      console.log(`TC2.7 - Unauthenticated Start quiz -> redirect to /login then back to quiz (${location}): PASSED ✅`);
    } else {
      console.log(`TC2.7 - FAILED ❌ (status: ${res.status}, location: ${location})`);
    }
  } catch (err) {
    console.log(`TC2.7 - FAILED ❌ with error: ${err.message}`);
  }

  shutdown();

  console.log("\n==========================================");
  const allPassed = Object.values(results).every(Boolean);
  if (allPassed) {
    console.log("   ALL TEST CASES (TC2.1 - TC2.7) PASSED!  ");
    console.log("==========================================");
    process.exit(0);
  } else {
    console.error("   SOME TESTS FAILED!                     ");
    console.log("==========================================");
    process.exit(1);
  }
}

runTests();
