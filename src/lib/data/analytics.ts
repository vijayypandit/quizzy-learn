import { prisma, isDbAvailable, markDbStatus } from "@/lib/prisma";
import { globalStore, getQuizzes, QuizWithQuestions } from "./db";
import { signAttemptReportPath } from "@/lib/security/report-url";

export type ScheduleState = "LIVE" | "UPCOMING" | "EXPIRED";

export function computeScheduleState(
  startAt?: string | Date | null,
  endAt?: string | Date | null
): ScheduleState {
  const now = Date.now();
  const start = startAt ? new Date(startAt).getTime() : null;
  const end = endAt ? new Date(endAt).getTime() : null;
  if (start && now < start) return "UPCOMING";
  if (end && now > end) return "EXPIRED";
  return "LIVE";
}

function monthDayLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export async function getStudentDashboardData(userId: string, role?: string) {
  const isAdmin = role === "SUPER_ADMIN";
  const approvedQuizzes = await getQuizzes({ includeDrafts: false, summaryOnly: true });

  const usersMap = new Map<string, { name: string; email: string }>();
  (globalStore.usersStore || []).forEach((u) => {
    usersMap.set(u.id, { name: u.name, email: u.email });
  });

  // Load user's attempts from DB (or memory fallback); SUPER_ADMIN Student View aggregates all students' attempts
  let userAttempts = Array.from(globalStore.attemptsStore!.values())
    .filter((a) => (isAdmin ? true : a.userId === userId))
    .map((a) => {
      const student = isAdmin ? usersMap.get(a.userId) : undefined;
      return {
        ...a,
        ...(isAdmin
          ? {
              studentName: student?.name || "Student",
              studentEmail: student?.email || a.userId,
            }
          : {}),
      };
    });

  let userCertificates = Array.from(globalStore.certificatesStore!.values()).filter(
    (c) => (isAdmin ? true : c.userId === userId)
  );

  if (isDbAvailable()) {
    try {
      const [dbAttempts, dbCerts] = await Promise.all([
        prisma.attempt.findMany({
          where: isAdmin ? undefined : { userId },
          include: {
            quiz: true,
            user: { select: { id: true, name: true, email: true } },
          },
          orderBy: { finishedAt: "desc" },
        }),
        prisma.certificate.findMany({
          where: isAdmin ? undefined : { userId },
          include: {
            attempt: true,
            quiz: { include: { organization: { select: { name: true } } } },
            user: true,
          },
          orderBy: { issuedAt: "desc" },
        }),
      ]);
      if (dbAttempts.length > 0) {
        userAttempts = dbAttempts.map((a) => {
          const ans = (a.answers as unknown as Array<{ isCorrect: boolean; selectedIndex: number | null }>) || [];
          return {
            id: a.id,
            userId: a.userId,
            ...(isAdmin
              ? {
                  studentName: a.user?.name || "Student",
                  studentEmail: a.user?.email || a.userId,
                }
              : {}),
            quizId: a.quizId,
            quizTitleEn: a.quiz.titleEn,
            quizTitleHi: a.quiz.titleHi || "",
            subject: a.quiz.subject,
            passingPercent: a.quiz.passingPercent,
            score: a.score,
            total: a.total,
            percentage: a.percentage,
            passed: a.passed,
            correctCount: ans.filter((x) => x.isCorrect).length,
            wrongCount: ans.filter((x) => !x.isCorrect && x.selectedIndex !== null).length,
            skippedCount: ans.filter((x) => x.selectedIndex === null).length,
            timeSpentSeconds: a.timeSpentSeconds || 0,
            answers: (a.answers as unknown as never[]) || [],
            startedAt: a.startedAt.toISOString(),
            finishedAt: (a.finishedAt || a.startedAt).toISOString(),
          };
        });
      }

      if (dbCerts.length > 0) {
        userCertificates = dbCerts.map((c) => ({
          id: c.id,
          attemptId: c.attemptId,
          userId: c.userId,
          recipientName: c.user?.name || "Student",
          quizId: c.quizId,
          quizTitle: c.quiz.titleEn,
          organizationName: c.quiz.organization?.name || "Quiz Mania",
          score: c.attempt.score,
          total: c.attempt.total,
          percentage: c.attempt.percentage,
          certificateCode: c.certificateCode,
          qrUrl: c.qrUrl || `/verify/${c.certificateCode}`,
          issuedAt: c.issuedAt.toISOString(),
        }));
      }
    } catch {
      markDbStatus(false);
    }
  }

  const attemptedQuizIds = new Set(userAttempts.map((a) => a.quizId));
  const totalAttempted = userAttempts.length;
  const totalPassed = userAttempts.filter((a) => a.passed).length;
  const totalFailed = totalAttempted - totalPassed;
  const avgScore =
    totalAttempted > 0
      ? Math.round((userAttempts.reduce((acc, a) => acc + a.percentage, 0) / totalAttempted) * 10) / 10
      : 0;
  const highestScore =
    totalAttempted > 0 ? Math.max(...userAttempts.map((a) => a.percentage)) : 0;

  const availableQuizzes = approvedQuizzes.map((q) => {
    const sched = computeScheduleState(q.startAt, q.endAt);
    const completed = attemptedQuizIds.has(q.id);
    const displayStatus = completed ? "COMPLETED" : sched;
    return {
      ...q,
      scheduleStatus: sched,
      displayStatus,
      maxMarks: q.maxMarks ?? q.questions.reduce((acc, x) => acc + (x.marks || 1), 0),
    };
  });

  const liveAvailableCount = availableQuizzes.filter((q) => q.scheduleStatus === "LIVE").length;

  // Charts (100% derived from real attempts)
  const performanceOverTime = [...userAttempts]
    .reverse()
    .map((a) => ({
      date: monthDayLabel(a.finishedAt),
      quizTitle: a.quizTitleEn.slice(0, 18),
      percentage: a.percentage,
      score: a.score,
    }));

  const passFailDistribution = [
    { name: "Passed", value: totalPassed },
    { name: "Failed", value: totalFailed },
  ];

  const subjectMap = new Map<string, { sum: number; count: number }>();
  userAttempts.forEach((a) => {
    const cur = subjectMap.get(a.subject) || { sum: 0, count: 0 };
    cur.sum += a.percentage;
    cur.count += 1;
    subjectMap.set(a.subject, cur);
  });
  const subjectPerformance = Array.from(subjectMap.entries()).map(([subject, v]) => ({
    subject,
    avgPercentage: Math.round((v.sum / v.count) * 10) / 10,
    attempts: v.count,
  }));

  return {
    stats: {
      totalAttempted,
      totalPassed,
      totalFailed,
      avgScore,
      highestScore,
      availableQuizzesCount: liveAvailableCount,
    },
    availableQuizzes,
    attempts: userAttempts.map((a) => ({
      ...a,
      reportUrl: signAttemptReportPath(a.id, a.quizTitleEn),
    })),
    certificates: userCertificates,
    charts: {
      performanceOverTime,
      passFailDistribution,
      subjectPerformance,
    },
  };
}

export async function getTeacherDashboardData(userId: string, role: string, orgId?: string | null) {
  const allQuizzes = await getQuizzes({ includeDrafts: true, includeAllApprovals: true });

  // Teachers see quizzes they created or belonging to their org; Admins see all
  const myQuizzes: QuizWithQuestions[] =
    role === "SUPER_ADMIN"
      ? allQuizzes
      : allQuizzes.filter(
          (q) => q.creatorId === userId || (orgId && q.orgId === orgId)
        );

  const myQuizIds = new Set(myQuizzes.map((q) => q.id));

  let attempts = Array.from(globalStore.attemptsStore!.values()).filter((a) =>
    myQuizIds.has(a.quizId)
  );
  const usersMap = new Map<string, { name: string; email: string }>();
  (globalStore.usersStore || []).forEach((u) => {
    usersMap.set(u.id, { name: u.name, email: u.email });
  });

  if (isDbAvailable() && myQuizIds.size > 0) {
    try {
      const dbAttempts = await prisma.attempt.findMany({
        where: { quizId: { in: Array.from(myQuizIds) } },
        select: {
          id: true,
          userId: true,
          quizId: true,
          score: true,
          total: true,
          percentage: true,
          passed: true,
          timeSpentSeconds: true,
          startedAt: true,
          finishedAt: true,
          user: { select: { id: true, name: true, email: true } },
          quiz: { select: { titleEn: true, titleHi: true, subject: true, passingPercent: true } },
        },
        orderBy: { finishedAt: "desc" },
      });
      if (dbAttempts.length > 0) {
        attempts = dbAttempts.map((a) => {
          usersMap.set(a.user.id, { name: a.user.name, email: a.user.email });
          return {
            id: a.id,
            userId: a.userId,
            quizId: a.quizId,
            quizTitleEn: a.quiz.titleEn,
            quizTitleHi: a.quiz.titleHi || "",
            subject: a.quiz.subject,
            passingPercent: a.quiz.passingPercent,
            score: a.score,
            total: a.total,
            percentage: a.percentage,
            passed: a.passed,
            correctCount: 0,
            wrongCount: 0,
            skippedCount: 0,
            timeSpentSeconds: a.timeSpentSeconds || 0,
            answers: [],
            startedAt: a.startedAt.toISOString(),
            finishedAt: (a.finishedAt || a.startedAt).toISOString(),
          };
        });
      }
    } catch {
      markDbStatus(false);
    }
  }

  const enrichedQuizzes = myQuizzes.map((q) => {
    const sched = computeScheduleState(q.startAt, q.endAt);
    const qAttempts = attempts.filter((a) => a.quizId === q.id);
    const qPassed = qAttempts.filter((a) => a.passed).length;
    const qScores = qAttempts.map((a) => a.percentage);
    return {
      ...q,
      scheduleStatus: sched,
      approvalStatus: q.approvalStatus || "APPROVED",
      participationStats: {
        attempted: qAttempts.length,
        passed: qPassed,
        failed: qAttempts.length - qPassed,
        avgScore:
          qScores.length > 0
            ? Math.round((qScores.reduce((s, v) => s + v, 0) / qScores.length) * 10) / 10
            : 0,
        highestScore: qScores.length > 0 ? Math.max(...qScores) : 0,
        lowestScore: qScores.length > 0 ? Math.min(...qScores) : 0,
      },
    };
  });

  const approvedCount = enrichedQuizzes.filter((q) => q.approvalStatus === "APPROVED").length;
  const pendingApprovalCount = enrichedQuizzes.filter(
    (q) => q.approvalStatus === "PENDING_APPROVAL"
  ).length;
  const liveCount = enrichedQuizzes.filter(
    (q) => q.status === "PUBLISHED" && q.approvalStatus === "APPROVED" && q.scheduleStatus === "LIVE"
  ).length;
  const upcomingCount = enrichedQuizzes.filter((q) => q.scheduleStatus === "UPCOMING").length;
  const expiredCount = enrichedQuizzes.filter((q) => q.scheduleStatus === "EXPIRED").length;

  const uniqueStudents = new Set(attempts.map((a) => a.userId));
  const avgStudentPerformance =
    attempts.length > 0
      ? Math.round((attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) * 10) / 10
      : 0;

  const participation = attempts.map((a) => {
    const student = usersMap.get(a.userId) || { name: "Student", email: a.userId };
    return {
      attemptId: a.id,
      studentName: student.name,
      studentEmail: student.email,
      quizId: a.quizId,
      quizTitle: a.quizTitleEn,
      attemptDate: a.finishedAt,
      score: a.score,
      total: a.total,
      percentage: a.percentage,
      passed: a.passed,
      timeSpentSeconds: a.timeSpentSeconds,
    };
  });

  // 6 Charts
  const creationMap = new Map<string, number>();
  enrichedQuizzes.forEach((q) => {
    const label = monthDayLabel(q.createdAt);
    creationMap.set(label, (creationMap.get(label) || 0) + 1);
  });
  const creationTrends = Array.from(creationMap.entries()).map(([date, count]) => ({ date, count }));

  const partMap = new Map<string, number>();
  attempts.forEach((a) => {
    const label = monthDayLabel(a.finishedAt);
    partMap.set(label, (partMap.get(label) || 0) + 1);
  });
  const participationTrends = Array.from(partMap.entries()).map(([date, attemptsCount]) => ({
    date,
    attempts: attemptsCount,
  }));

  const passedTotal = attempts.filter((a) => a.passed).length;
  const passFailDistribution = [
    { name: "Passed", value: passedTotal },
    { name: "Failed", value: attempts.length - passedTotal },
  ];

  const quizAvgScores = enrichedQuizzes.slice(0, 8).map((q) => ({
    quiz: q.titleEn.slice(0, 16),
    avgScore: q.participationStats.avgScore,
    participants: q.participationStats.attempted,
  }));

  const statusDistribution = [
    { name: "Live", value: liveCount },
    { name: "Upcoming", value: upcomingCount },
    { name: "Expired", value: expiredCount },
  ];

  const studentPerformanceComparison = participation.slice(0, 8).map((p) => ({
    student: p.studentName.slice(0, 14),
    percentage: p.percentage,
  }));

  return {
    stats: {
      totalCreated: enrichedQuizzes.length,
      approvedCount,
      pendingApprovalCount,
      liveCount,
      upcomingCount,
      expiredCount,
      totalParticipants: uniqueStudents.size,
      avgStudentPerformance,
    },
    quizzes: enrichedQuizzes,
    participation: participation.map((p) => ({
      ...p,
      reportUrl: signAttemptReportPath(p.attemptId, p.quizTitle),
    })),
    charts: {
      creationTrends,
      participationTrends,
      passFailDistribution,
      quizAvgScores,
      statusDistribution,
      studentPerformanceComparison,
    },
  };
}

export async function getAdminDashboardData() {
  const allQuizzes = await getQuizzes({ includeDrafts: true, includeAllApprovals: true, summaryOnly: true });
  let users = (globalStore.usersStore || []).map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    status: "ACTIVE",
    orgId: null as string | null,
    createdAt: u.createdAt,
  }));
  let organizations = Array.from(globalStore.organizationsStore!.values());
  let attempts = Array.from(globalStore.attemptsStore!.values());
  const feedbacks = globalStore.feedbacksStore || [];

  if (isDbAvailable()) {
    try {
      const [dbUsers, dbOrgs, dbAttempts] = await Promise.all([
        prisma.user.findMany({
          select: { id: true, name: true, email: true, role: true, status: true, orgId: true, createdAt: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.organization.findMany({
          select: { id: true, name: true, slug: true, logo: true, description: true, purpose: true, status: true, createdById: true, createdAt: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.attempt.findMany({
          select: {
            id: true,
            userId: true,
            quizId: true,
            score: true,
            total: true,
            percentage: true,
            passed: true,
            timeSpentSeconds: true,
            startedAt: true,
            finishedAt: true,
            quiz: { select: { titleEn: true } },
          },
          orderBy: { finishedAt: "desc" },
        }),
      ]);

      if (dbUsers.length > 0) {
        users = dbUsers.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          status: u.status,
          orgId: u.orgId,
          createdAt: u.createdAt.toISOString(),
        }));
      }

      if (dbOrgs.length > 0) {
        organizations = dbOrgs.map((o) => ({
          id: o.id,
          name: o.name,
          slug: o.slug,
          logo: o.logo,
          description: o.description || "",
          purpose: o.purpose || "",
          status: o.status,
          createdById: o.createdById,
          createdAt: o.createdAt.toISOString(),
        }));
      }

      if (dbAttempts.length > 0) {
        attempts = dbAttempts.map((a) => ({
          id: a.id,
          userId: a.userId,
          quizId: a.quizId,
          quizTitleEn: a.quiz.titleEn,
          subject: "",
          passingPercent: 50,
          score: a.score,
          total: a.total,
          percentage: a.percentage,
          passed: a.passed,
          correctCount: 0,
          wrongCount: 0,
          skippedCount: 0,
          timeSpentSeconds: a.timeSpentSeconds || 0,
          answers: [],
          startedAt: a.startedAt.toISOString(),
          finishedAt: (a.finishedAt || a.startedAt).toISOString(),
        }));
      }
    } catch {
      markDbStatus(false);
    }
  }

  const students = users.filter((u) => u.role === "LEARNER");
  const teachers = users.filter((u) => u.role === "CREATOR");

  const enrichedQuizzes = allQuizzes.map((q) => ({
    ...q,
    scheduleStatus: computeScheduleState(q.startAt, q.endAt),
    approvalStatus: q.approvalStatus || "APPROVED",
  }));

  const liveQuizzes = enrichedQuizzes.filter(
    (q) => q.status === "PUBLISHED" && q.approvalStatus === "APPROVED" && q.scheduleStatus === "LIVE"
  ).length;
  const pendingApprovals = enrichedQuizzes.filter(
    (q) => q.approvalStatus === "PENDING_APPROVAL"
  ).length;
  const passedAttempts = attempts.filter((a) => a.passed).length;

  // 8 Charts
  const groupDates = <T extends { createdAt: string }>(items: T[]) => {
    const m = new Map<string, number>();
    items.forEach((i) => {
      const l = monthDayLabel(i.createdAt);
      m.set(l, (m.get(l) || 0) + 1);
    });
    return Array.from(m.entries()).map(([date, count]) => ({ date, count }));
  };

  const approvedQ = enrichedQuizzes.filter((q) => q.approvalStatus === "APPROVED").length;
  const pendingQ = enrichedQuizzes.filter((q) => q.approvalStatus === "PENDING_APPROVAL").length;
  const rejectedQ = enrichedQuizzes.filter((q) => q.approvalStatus === "REJECTED").length;

  const upcomingQ = enrichedQuizzes.filter((q) => q.scheduleStatus === "UPCOMING").length;
  const expiredQ = enrichedQuizzes.filter((q) => q.scheduleStatus === "EXPIRED").length;

  const attemptDatesMap = new Map<string, number>();
  attempts.forEach((a) => {
    const l = monthDayLabel(a.finishedAt);
    attemptDatesMap.set(l, (attemptDatesMap.get(l) || 0) + 1);
  });

  return {
    stats: {
      totalStudents: students.length,
      totalTeachers: teachers.length,
      totalInstitutes: organizations.length,
      totalQuizzes: enrichedQuizzes.length,
      liveQuizzes,
      pendingApprovals,
      totalAttempts: attempts.length,
      passedAttempts,
      failedAttempts: attempts.length - passedAttempts,
    },
    students: students.map((s) => {
      const sAttempts = attempts.filter((a) => a.userId === s.id);
      const sAvg =
        sAttempts.length > 0
          ? Math.round((sAttempts.reduce((acc, a) => acc + a.percentage, 0) / sAttempts.length) * 10) / 10
          : 0;
      return { ...s, attemptsCount: sAttempts.length, avgPercentage: sAvg };
    }),
    teachers: teachers.map((t) => {
      const tQuizzes = enrichedQuizzes.filter((q) => q.creatorId === t.id);
      const org = organizations.find((o) => o.id === t.orgId || o.createdById === t.id);
      return { ...t, quizzesCount: tQuizzes.length, organizationName: org?.name || "Independent" };
    }),
    organizations: organizations.map((o) => ({
      ...o,
      quizzesCount: enrichedQuizzes.filter((q) => q.orgId === o.id).length,
      teachersCount: teachers.filter((t) => t.orgId === o.id || t.id === o.createdById).length,
    })),
    quizzes: enrichedQuizzes,
    feedbacks,
    charts: {
      studentRegistrationTrends: groupDates(students),
      teacherRegistrationTrends: groupDates(teachers),
      instituteStats: [
        { name: "Approved", value: organizations.filter((o) => o.status === "APPROVED").length },
        { name: "Pending", value: organizations.filter((o) => o.status === "PENDING").length },
        { name: "Rejected", value: organizations.filter((o) => o.status === "REJECTED").length },
      ],
      quizCreationTrends: groupDates(enrichedQuizzes),
      approvalDistribution: [
        { name: "Approved", value: approvedQ },
        { name: "Pending", value: pendingQ },
        { name: "Rejected", value: rejectedQ },
      ],
      scheduleDistribution: [
        { name: "Live", value: liveQuizzes },
        { name: "Upcoming", value: upcomingQ },
        { name: "Expired", value: expiredQ },
      ],
      attemptsTrends: Array.from(attemptDatesMap.entries()).map(([date, count]) => ({ date, count })),
      passFailDistribution: [
        { name: "Passed", value: passedAttempts },
        { name: "Failed", value: attempts.length - passedAttempts },
      ],
    },
  };
}
