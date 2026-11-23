async function benchmark() {
  console.log("Waiting for Next.js dev server to be ready on port 3000...");
  let ready = false;
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch("http://localhost:3000/api/quizzes");
      if (res.status === 200) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }

  if (!ready) {
    console.error("Server did not become ready in time.");
    process.exit(1);
  }

  console.log("\n========================================================");
  console.log("             API RESPONSE TIME BENCHMARKS               ");
  console.log("========================================================\n");

  const endpoints = [
    { name: "GET /api/quizzes", url: "http://localhost:3000/api/quizzes" },
    { name: "GET /api/feedbacks", url: "http://localhost:3000/api/feedbacks" },
    { name: "GET /api/partners", url: "http://localhost:3000/api/partners" },
    { name: "GET /api/quizzes/quiz-current-affairs-003", url: "http://localhost:3000/api/quizzes/quiz-current-affairs-003" },
    { name: "GET /api/admin/overview", url: "http://localhost:3000/api/admin/overview" },
    { name: "POST /api/feedbacks (validation)", url: "http://localhost:3000/api/feedbacks", method: "POST", body: JSON.stringify({ comment: "Lightning fast now!" }) },
  ];

  for (const ep of endpoints) {
    const times = [];
    let status = 0;
    // Run 3 iterations
    for (let i = 0; i < 3; i++) {
      const start = performance.now();
      const res = await fetch(ep.url, {
        method: ep.method || "GET",
        headers: ep.body ? { "Content-Type": "application/json" } : {},
        body: ep.body,
      });
      const end = performance.now();
      status = res.status;
      await res.text();
      times.push(end - start);
    }
    const avg = (times.reduce((a, b) => a + b, 0) / times.length).toFixed(1);
    const min = Math.min(...times).toFixed(1);
    console.log(`[Status ${status}] ${ep.name.padEnd(35)} -> Avg: ${avg}ms (Fastest: ${min}ms) ✅`);
  }
}

benchmark();
