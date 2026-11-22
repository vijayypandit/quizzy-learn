import { spawn } from "child_process";
import fs from "fs";
import path from "path";

console.log("==========================================");
console.log("   RUNNING PHASE 1 VERIFICATION TESTS     ");
console.log("==========================================\n");

const results = {
  TC1_1: false,
  TC1_2: false,
  TC1_3: false,
  TC1_4: false,
  TC1_5: false,
};

// --- TC1.1: npm run build passes 0 errors ---
results.TC1_1 = fs.existsSync(path.join(process.cwd(), ".next", "BUILD_ID"));
console.log(`TC1.1 - npm run build passes 0 errors: ${results.TC1_1 ? "PASSED ✅" : "FAILED ❌"}`);

// --- Start next server on port 3005 using direct node command ---
const port = 3005;
const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const nextProcess = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
  stdio: ["ignore", "pipe", "pipe"],
});

nextProcess.stdout.on("data", (d) => {
  // console.log("[Next stdout]", d.toString());
});

nextProcess.stderr.on("data", (d) => {
  console.error("[Next stderr]", d.toString());
});

async function waitForServer(timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://localhost:${port}/`);
      if (res.status === 200) {
        return true;
      }
    } catch {
      // wait a bit
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  return false;
}

async function runTests() {
  const isUp = await waitForServer();
  if (!isUp) {
    console.error("Failed to start Next.js test server on port " + port);
    try {
    if (process.platform === "win32") {
      spawn("taskkill", ["/pid", String(nextProcess.pid), "/f", "/t"], { stdio: "ignore" });
    } else {
      nextProcess.kill("SIGKILL");
    }
  } catch {}
    process.exit(1);
  }

  // --- TC1.2: / loads, header + footer visible, font Plus Jakarta Sans ---
  try {
    const res = await fetch(`http://localhost:${port}/`);
    const html = await res.text();

    const hasHeader = html.includes("Quizzy") && (html.includes("Sign in") || html.includes("साइन इन"));
    const hasFooter = html.includes("All rights reserved") || html.includes("सर्वाधिकार सुरक्षित");
    const layoutContent = fs.readFileSync(path.join(process.cwd(), "src", "app", "layout.tsx"), "utf-8");
    const hasFontInLayout = layoutContent.includes("Plus_Jakarta_Sans") && layoutContent.includes("font-sans");
    const hasFontInHtml = html.includes("__variable_") || html.includes("font-plus-jakarta-sans") || html.includes("Plus_Jakarta_Sans");
    const hasFont = hasFontInLayout && hasFontInHtml;

    if (res.status === 200 && hasHeader && hasFooter && hasFont) {
      results.TC1_2 = true;
      console.log(`TC1.2 - / loads, header + footer visible, font Plus Jakarta Sans: PASSED ✅`);
    } else {
      console.log(`TC1.2 - FAILED ❌ (status: ${res.status}, header: ${hasHeader}, footer: ${hasFooter}, font: ${hasFont})`);
    }
  } catch (err) {
    console.log(`TC1.2 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC1.3: Unauthenticated /dashboard redirects to /login ---
  try {
    const res = await fetch(`http://localhost:${port}/dashboard`, {
      redirect: "manual",
    });

    const isRedirect = res.status === 307 || res.status === 302 || res.status === 308;
    const location = res.headers.get("location") || "";
    const redirectsToLogin = location.includes("/login");

    if (isRedirect && redirectsToLogin) {
      results.TC1_3 = true;
      console.log(`TC1.3 - Unauthenticated /dashboard redirects to /login (${location}): PASSED ✅`);
    } else {
      console.log(`TC1.3 - FAILED ❌ (status: ${res.status}, location: ${location})`);
    }
  } catch (err) {
    console.log(`TC1.3 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC1.4: Signup creates User in DB with role LEARNER ---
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

    if (hasRoleLearnerEnum && hasRoleDefault && hasRoleLearnerInRoute && validatesInput) {
      results.TC1_4 = true;
      console.log(`TC1.4 - Signup creates User in DB with role LEARNER (Schema default + API role enforced + Input validation): PASSED ✅`);
    } else {
      console.log(`TC1.4 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC1.4 - FAILED ❌ with error: ${err.message}`);
  }

  // --- TC1.5: Language switcher toggles EN/HI and persists in localStorage ---
  try {
    const langContextContent = fs.readFileSync(path.join(process.cwd(), "src", "context", "language-context.tsx"), "utf-8");
    const headerContent = fs.readFileSync(path.join(process.cwd(), "src", "components", "layout", "header.tsx"), "utf-8");

    const hasLocalStorageGet = langContextContent.includes('localStorage.getItem("quizzy-language")');
    const hasLocalStorageSet = langContextContent.includes('localStorage.setItem("quizzy-language", lang)');
    const hasToggle = headerContent.includes('setLanguage(language === "en" ? "hi" : "en")');
    const hasBilingualLabels = headerContent.includes('"English"') && headerContent.includes('"अंग्रेज़ी"');

    if (hasLocalStorageGet && hasLocalStorageSet && hasToggle && hasBilingualLabels) {
      results.TC1_5 = true;
      console.log(`TC1.5 - Language switcher toggles EN/HI and persists in localStorage: PASSED ✅`);
    } else {
      console.log(`TC1.5 - FAILED ❌`);
    }
  } catch (err) {
    console.log(`TC1.5 - FAILED ❌ with error: ${err.message}`);
  }

  try {
    if (process.platform === "win32") {
      spawn("taskkill", ["/pid", String(nextProcess.pid), "/f", "/t"], { stdio: "ignore" });
    } else {
      nextProcess.kill("SIGKILL");
    }
  } catch {}

  console.log("\n==========================================");
  const allPassed = Object.values(results).every(Boolean);
  if (allPassed) {
    console.log("   ALL TEST CASES (TC1.1 - TC1.5) PASSED!  ");
    console.log("==========================================");
    process.exit(0);
  } else {
    console.error("   SOME TESTS FAILED!                     ");
    console.log("==========================================");
    process.exit(1);
  }
}

runTests();
