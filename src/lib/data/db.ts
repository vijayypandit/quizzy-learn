import { prisma, isDbAvailable, markDbStatus } from "@/lib/prisma";
import {
  SEED_QUIZZES,
  SEED_ORGANIZATION,
  SeedQuiz,
  SeedOrganization,
  SeedFeedback,
} from "./seed-data";
import { QuizCreateFormValues, QuestionFormValues } from "@/lib/validations/quiz";

export interface QuizFilterParams {
  search?: string;
  subject?: string;
  language?: string;
  sort?: "newest" | "oldest";
  partnerOnly?: boolean;
  isChallenge?: boolean;
  creatorId?: string;
  includeDrafts?: boolean;
}

export interface QuizWithQuestions extends SeedQuiz {
  questions: QuestionFormValues[];
}

export interface AttemptAnswerDetail {
  questionId: string;
  questionTextEn: string;
  questionTextHi?: string;
  options: Array<{ textEn: string; textHi?: string }>;
  selectedIndex: number | null;
  selectedOptionText?: string;
  correctIndex: number;
  correctOptionText: string;
  isCorrect: boolean;
  marksAwarded: number;
  explanation: string;
}

export interface AttemptRecord {
  id: string;
  userId: string;
  quizId: string;
  quizTitleEn: string;
  quizTitleHi?: string;
  subject: string;
  passingPercent: number;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  timeSpentSeconds: number;
  answers: AttemptAnswerDetail[];
  startedAt: string;
  finishedAt: string;
}

export interface CertificateRecord {
  id: string;
  attemptId: string;
  userId: string;
  recipientName: string;
  quizId: string;
  quizTitle: string;
  organizationName?: string;
  score: number;
  total: number;
  percentage: number;
  certificateCode: string; // QZ-2026-XXXXX
  qrUrl: string;
  issuedAt: string;
}

export interface OrganizationMember {
  id: string;
  email: string;
  role: "ADMIN" | "MEMBER";
  joinedAt: string;
}

export interface OrganizationRecord {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  description: string;
  email?: string;
  status: "APPROVED" | "PENDING" | "REJECTED";
  createdById: string;
  createdAt: string;
  members?: OrganizationMember[];
}

// In-memory persistent store for development & mock fallback
export const globalStore = globalThis as unknown as {
  quizzesStore?: Map<string, QuizWithQuestions>;
  feedbacksStore?: SeedFeedback[];
  attemptsStore?: Map<string, AttemptRecord>;
  certificatesStore?: Map<string, CertificateRecord>;
  organizationsStore?: Map<string, OrganizationRecord>;
  usersStore?: Array<{ id: string; name: string; email: string; role: string; createdAt: string }>;
};

if (!globalStore.certificatesStore) {
  globalStore.certificatesStore = new Map<string, CertificateRecord>();
}

if (!globalStore.organizationsStore) {
  globalStore.organizationsStore = new Map<string, OrganizationRecord>();
  globalStore.organizationsStore.set(SEED_ORGANIZATION.id, {
    ...SEED_ORGANIZATION,
    email: "contact@vijayclasses.com",
    createdAt: "2026-11-10T00:00:00.000Z",
    members: [
      { id: "mem-1", email: "admin@vijayclasses.com", role: "ADMIN", joinedAt: "2026-11-10T00:00:00.000Z" },
      { id: "mem-2", email: "faculty@vijayclasses.com", role: "MEMBER", joinedAt: "2026-11-12T00:00:00.000Z" },
    ],
  });
}

if (!globalStore.usersStore) {
  globalStore.usersStore = [
    { id: "user-super-1", name: "System Admin", email: "admin@quizmania.com", role: "SUPER_ADMIN", createdAt: "2026-11-01T00:00:00.000Z" },
    { id: "user-creator-1", name: "Vijay Classes Faculty", email: "faculty@vijayclasses.com", role: "ORG_ADMIN", createdAt: "2026-11-10T00:00:00.000Z" },
    { id: "user-learner-1", name: "Rahul Sharma", email: "rahul@example.com", role: "LEARNER", createdAt: "2026-11-15T00:00:00.000Z" },
    { id: "user-learner-2", name: "Priya Patel", email: "priya@example.com", role: "LEARNER", createdAt: "2026-11-16T00:00:00.000Z" },
  ];
}

if (!globalStore.attemptsStore) {
  globalStore.attemptsStore = new Map<string, AttemptRecord>();
}

if (!globalStore.quizzesStore) {
  globalStore.quizzesStore = new Map<string, QuizWithQuestions>();

  SEED_QUIZZES.forEach((sq) => {
    const sampleQuestions: QuestionFormValues[] = [
      {
        id: `q-${sq.id}-1`,
        textEn: `Core diagnostic question for ${sq.titleEn}?`,
        textHi: `${sq.titleHi || sq.titleEn} के लिए मुख्य प्रश्न?`,
        options: [
          { textEn: "Fundamental Concept A", textHi: "मूल सिद्धांत A" },
          { textEn: "Fundamental Concept B", textHi: "मूल सिद्धांत B" },
          { textEn: "Fundamental Concept C", textHi: "मूल सिद्धांत C" },
          { textEn: "Fundamental Concept D", textHi: "मूल सिद्धांत D" },
        ],
        correctIndex: 0,
        marks: 1,
        explanation: "Option A represents the correct foundational principle.",
      },
      {
        id: `q-${sq.id}-2`,
        textEn: `Which factor is critical in ${sq.subject}?`,
        textHi: `${sq.subject} में कौन सा कारक महत्वपूर्ण है?`,
        options: [
          { textEn: "Variable X", textHi: "चर X" },
          { textEn: "Variable Y", textHi: "चर Y" },
          { textEn: "Key Factor Z", textHi: "मुख्य कारक Z" },
          { textEn: "None of the above", textHi: "उपरोक्त में से कोई नहीं" },
        ],
        correctIndex: 2,
        marks: 1,
        explanation: "Key Factor Z is universally recognized.",
      },
    ];

    globalStore.quizzesStore!.set(sq.id, {
      ...sq,
      questions: sampleQuestions,
    });
  });
}

export async function getQuizzes(params: QuizFilterParams = {}): Promise<QuizWithQuestions[]> {
  if (isDbAvailable()) {
    try {
      const dbQuizzes = await prisma.quiz.findMany({
        where: {
          ...(params.includeDrafts ? {} : { status: "PUBLISHED" }),
          ...(params.subject && params.subject !== "All" && params.subject !== "Open now" && params.subject !== "Rewards"
            ? { subject: params.subject }
            : {}),
          ...(params.isChallenge ? { isChallenge: true } : {}),
          ...(params.partnerOnly ? { isPartner: true } : {}),
          ...(params.creatorId ? { creatorId: params.creatorId } : {}),
        },
        include: {
          organization: true,
          questions: true,
        },
        orderBy: {
          createdAt: params.sort === "oldest" ? "asc" : "desc",
        },
      });

      if (dbQuizzes && dbQuizzes.length > 0) {
        let filtered = dbQuizzes.map((q) => ({
          id: q.id,
          titleEn: q.titleEn,
          titleHi: q.titleHi || "",
          descriptionEn: q.descriptionEn,
          descriptionHi: q.descriptionHi || "",
          subject: q.subject,
          language: q.language as "EN" | "HI" | "BOTH",
          durationMinutes: q.durationMinutes,
          totalQuestions: q.questions?.length || 20,
          passingPercent: q.passingPercent,
          startAt: q.startAt ? q.startAt.toISOString() : null,
          endAt: q.endAt ? q.endAt.toISOString() : null,
          isChallenge: q.isChallenge,
          isPartner: q.isPartner,
          status: q.status as "PUBLISHED" | "DRAFT",
          creatorId: q.creatorId,
          orgId: q.orgId,
          createdAt: q.createdAt.toISOString(),
          questions: (q.questions || []).map((quest) => ({
            id: quest.id,
            textEn: quest.textEn,
            textHi: quest.textHi || "",
            options: (quest.options as unknown as QuestionFormValues["options"]) || [],
            correctIndex: quest.correctIndex,
            marks: quest.marks,
            explanation: quest.explanation || "",
          })),
        }));

        if (params.search) {
          const query = params.search.toLowerCase();
          filtered = filtered.filter(
            (q) =>
              q.titleEn.toLowerCase().includes(query) ||
              q.titleHi.toLowerCase().includes(query) ||
              q.descriptionEn.toLowerCase().includes(query) ||
              q.descriptionHi.toLowerCase().includes(query) ||
              q.subject.toLowerCase().includes(query)
          );
        }

        if (params.language && params.language !== "ALL") {
          filtered = filtered.filter((q) => {
            if (params.language === "HI") return q.language === "HI" || q.language === "BOTH";
            if (params.language === "EN") return q.language === "EN" || q.language === "BOTH";
            if (params.language === "BOTH") return q.language === "BOTH";
            return true;
          });
        }

        return filtered;
      }
    } catch {
      markDbStatus(false);
    }
  }

  let quizzes = Array.from(globalStore.quizzesStore!.values());

  if (!params.includeDrafts) {
    quizzes = quizzes.filter((q) => q.status === "PUBLISHED");
  }

  if (params.creatorId) {
    quizzes = quizzes.filter((q) => q.creatorId === params.creatorId);
  }

  if (params.search) {
    const query = params.search.toLowerCase().trim();
    quizzes = quizzes.filter(
      (q) =>
        q.titleEn.toLowerCase().includes(query) ||
        q.titleHi.toLowerCase().includes(query) ||
        q.descriptionEn.toLowerCase().includes(query) ||
        q.descriptionHi.toLowerCase().includes(query) ||
        q.subject.toLowerCase().includes(query)
    );
  }

  if (params.subject && params.subject !== "All" && params.subject !== "Open now" && params.subject !== "Rewards") {
    quizzes = quizzes.filter(
      (q) => q.subject.toLowerCase() === params.subject?.toLowerCase()
    );
  }

  if (params.subject === "Rewards") {
    quizzes = quizzes.filter((q) => q.isChallenge);
  }

  if (params.language && params.language !== "ALL") {
    quizzes = quizzes.filter((q) => {
      if (params.language === "HI") return q.language === "HI" || q.language === "BOTH";
      if (params.language === "EN") return q.language === "EN" || q.language === "BOTH";
      if (params.language === "BOTH") return q.language === "BOTH";
      return true;
    });
  }

  if (params.partnerOnly) {
    quizzes = quizzes.filter((q) => q.isPartner);
  }

  if (params.sort === "oldest") {
    quizzes.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  } else {
    quizzes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  return quizzes;
}

export async function getQuizById(id: string): Promise<QuizWithQuestions | null> {
  if (isDbAvailable()) {
    try {
      const dbQuiz = await prisma.quiz.findUnique({
        where: { id },
        include: {
          organization: true,
          questions: true,
        },
      });

      if (dbQuiz) {
        return {
          id: dbQuiz.id,
          titleEn: dbQuiz.titleEn,
          titleHi: dbQuiz.titleHi || "",
          descriptionEn: dbQuiz.descriptionEn,
          descriptionHi: dbQuiz.descriptionHi || "",
          subject: dbQuiz.subject,
          language: dbQuiz.language as "EN" | "HI" | "BOTH",
          durationMinutes: dbQuiz.durationMinutes,
          totalQuestions: dbQuiz.questions.length,
          passingPercent: dbQuiz.passingPercent,
          startAt: dbQuiz.startAt ? dbQuiz.startAt.toISOString() : null,
          endAt: dbQuiz.endAt ? dbQuiz.endAt.toISOString() : null,
          isChallenge: dbQuiz.isChallenge,
          isPartner: dbQuiz.isPartner,
          status: dbQuiz.status as "PUBLISHED" | "DRAFT",
          creatorId: dbQuiz.creatorId,
          orgId: dbQuiz.orgId,
          createdAt: dbQuiz.createdAt.toISOString(),
          questions: dbQuiz.questions.map((quest) => ({
            id: quest.id,
            textEn: quest.textEn,
            textHi: quest.textHi || "",
            options: (quest.options as unknown as QuestionFormValues["options"]) || [],
            correctIndex: quest.correctIndex,
            marks: quest.marks,
            explanation: quest.explanation || "",
          })),
        };
      }
    } catch {
      markDbStatus(false);
    }
  }

  return globalStore.quizzesStore!.get(id) || null;
}

export async function createQuiz(
  data: QuizCreateFormValues,
  creatorId = "creator-admin-001"
): Promise<QuizWithQuestions> {
  const quizId = `quiz-${Date.now()}`;
  const now = new Date().toISOString();

  const formattedQuestions: QuestionFormValues[] = data.questions.map((q, idx) => ({
    ...q,
    id: q.id || `q-${quizId}-${idx + 1}`,
  }));

  const newQuiz: QuizWithQuestions = {
    id: quizId,
    titleEn: data.titleEn,
    titleHi: data.titleHi || "",
    descriptionEn: data.descriptionEn,
    descriptionHi: data.descriptionHi || "",
    subject: data.subject,
    language: data.language,
    durationMinutes: data.durationMinutes,
    totalQuestions: formattedQuestions.length,
    passingPercent: data.passingPercent,
    startAt: data.startAt || "2026-11-17T14:30:00.000Z",
    endAt: data.endAt || "2026-11-30T06:30:00.000Z",
    isChallenge: data.isChallenge,
    isPartner: data.isPartner,
    status: data.status,
    creatorId,
    orgId: data.isPartner ? "org-vijay-classes-001" : null,
    createdAt: now,
    questions: formattedQuestions,
  };

  if (isDbAvailable()) {
    try {
      await prisma.quiz.create({
        data: {
          id: newQuiz.id,
          titleEn: newQuiz.titleEn,
          titleHi: newQuiz.titleHi,
          descriptionEn: newQuiz.descriptionEn,
          descriptionHi: newQuiz.descriptionHi,
          subject: newQuiz.subject,
          language: newQuiz.language,
          durationMinutes: newQuiz.durationMinutes,
          passingPercent: newQuiz.passingPercent,
          startAt: newQuiz.startAt ? new Date(newQuiz.startAt) : null,
          endAt: newQuiz.endAt ? new Date(newQuiz.endAt) : null,
          isChallenge: newQuiz.isChallenge,
          isPartner: newQuiz.isPartner,
          status: newQuiz.status,
          creatorId,
          orgId: newQuiz.orgId,
          questions: {
            create: formattedQuestions.map((q) => ({
              id: q.id,
              textEn: q.textEn,
              textHi: q.textHi,
              options: q.options as unknown as object,
              correctIndex: q.correctIndex,
              marks: q.marks,
              explanation: q.explanation,
            })),
          },
        },
      });
    } catch {
      markDbStatus(false);
    }
  }

  globalStore.quizzesStore!.set(quizId, newQuiz);
  return newQuiz;
}

export async function updateQuiz(
  id: string,
  data: Partial<QuizCreateFormValues>
): Promise<QuizWithQuestions | null> {
  const existing = await getQuizById(id);
  if (!existing) return null;

  const updatedQuestions = data.questions ? data.questions.map((q, idx) => ({
    ...q,
    id: q.id || `q-${id}-${idx + 1}`,
  })) : existing.questions;

  const updated: QuizWithQuestions = {
    ...existing,
    ...data,
    totalQuestions: updatedQuestions.length,
    questions: updatedQuestions,
  };

  if (isDbAvailable()) {
    try {
      await prisma.quiz.update({
        where: { id },
        data: {
          ...(data.titleEn ? { titleEn: data.titleEn } : {}),
          ...(data.titleHi !== undefined ? { titleHi: data.titleHi } : {}),
          ...(data.descriptionEn ? { descriptionEn: data.descriptionEn } : {}),
          ...(data.descriptionHi !== undefined ? { descriptionHi: data.descriptionHi } : {}),
          ...(data.subject ? { subject: data.subject } : {}),
          ...(data.language ? { language: data.language } : {}),
          ...(data.durationMinutes ? { durationMinutes: data.durationMinutes } : {}),
          ...(data.passingPercent ? { passingPercent: data.passingPercent } : {}),
          ...(data.status ? { status: data.status } : {}),
          ...(data.isChallenge !== undefined ? { isChallenge: data.isChallenge } : {}),
          ...(data.isPartner !== undefined ? { isPartner: data.isPartner } : {}),
        },
      });
    } catch {
      markDbStatus(false);
    }
  }

  globalStore.quizzesStore!.set(id, updated);
  return updated;
}

export async function deleteQuestion(quizId: string, questionId: string): Promise<QuizWithQuestions | null> {
  const quiz = await getQuizById(quizId);
  if (!quiz) return null;

  const newQuestions = quiz.questions.filter((q) => q.id !== questionId);
  const updated: QuizWithQuestions = {
    ...quiz,
    totalQuestions: newQuestions.length,
    questions: newQuestions,
  };

  if (isDbAvailable()) {
    try {
      await prisma.question.delete({
        where: { id: questionId },
      });
    } catch {
      markDbStatus(false);
    }
  }

  globalStore.quizzesStore!.set(quizId, updated);
  return updated;
}

export async function createAttempt(input: {
  quizId: string;
  userId?: string;
  userAnswers: Array<{ questionId: string; selectedIndex: number | null }>;
  timeSpentSeconds?: number;
  startedAt?: string;
}): Promise<AttemptRecord> {
  const quiz = await getQuizById(input.quizId);
  if (!quiz) {
    throw new Error("Quiz not found");
  }

  const userId = input.userId || "learner-default-001";
  const now = new Date().toISOString();
  const startedAt = input.startedAt || now;

  let score = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  const total = quiz.questions.length;

  const answerMap = new Map<string, number | null>();
  input.userAnswers.forEach((ans) => {
    answerMap.set(ans.questionId, ans.selectedIndex);
  });

  const detailedAnswers: AttemptAnswerDetail[] = quiz.questions.map((quest) => {
    const selected = answerMap.has(quest.id || "") ? answerMap.get(quest.id || "")! : null;
    const isAnswered = selected !== null && selected !== undefined;
    const isCorrect = isAnswered && selected === quest.correctIndex;

    if (!isAnswered) {
      skippedCount++;
    } else if (isCorrect) {
      correctCount++;
      score += quest.marks || 1;
    } else {
      wrongCount++;
    }

    const selectedOption = isAnswered && selected >= 0 && selected < quest.options.length
      ? quest.options[selected].textEn
      : "Not Answered";

    const correctOption = quest.options[quest.correctIndex]?.textEn || "Option";

    return {
      questionId: quest.id || `q-${Math.random()}`,
      questionTextEn: quest.textEn,
      questionTextHi: quest.textHi,
      options: quest.options,
      selectedIndex: selected,
      selectedOptionText: selectedOption,
      correctIndex: quest.correctIndex,
      correctOptionText: correctOption,
      isCorrect,
      marksAwarded: isCorrect ? (quest.marks || 1) : 0,
      explanation: quest.explanation || "No explanation provided.",
    };
  });

  const percentage = total > 0 ? Math.round((correctCount / total) * 100 * 10) / 10 : 0;
  const passed = percentage >= (quiz.passingPercent || 40);

  const attemptId = `attempt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  const attemptRecord: AttemptRecord = {
    id: attemptId,
    userId,
    quizId: quiz.id,
    quizTitleEn: quiz.titleEn,
    quizTitleHi: quiz.titleHi,
    subject: quiz.subject,
    passingPercent: quiz.passingPercent,
    score,
    total,
    percentage,
    passed,
    correctCount,
    wrongCount,
    skippedCount,
    timeSpentSeconds: input.timeSpentSeconds || 0,
    answers: detailedAnswers,
    startedAt,
    finishedAt: now,
  };

  if (isDbAvailable()) {
    try {
      await prisma.attempt.create({
        data: {
          id: attemptId,
          userId,
          quizId: quiz.id,
          score: correctCount,
          total,
          percentage,
          passed,
          answers: detailedAnswers as unknown as object,
          startedAt: new Date(startedAt),
          finishedAt: new Date(now),
        },
      });
    } catch {
      markDbStatus(false);
    }
  }

  globalStore.attemptsStore!.set(attemptId, attemptRecord);
  return attemptRecord;
}

export async function getAttemptById(attemptId: string): Promise<AttemptRecord | null> {
  if (isDbAvailable()) {
    try {
      const dbAttempt = await prisma.attempt.findUnique({
        where: { id: attemptId },
        include: {
          quiz: true,
        },
      });

      if (dbAttempt) {
        const answers = (dbAttempt.answers as unknown as AttemptAnswerDetail[]) || [];
        const correctCount = answers.filter((a) => a.isCorrect).length;
        const wrongCount = answers.filter((a) => !a.isCorrect && a.selectedIndex !== null).length;
        const skippedCount = answers.filter((a) => a.selectedIndex === null).length;

        return {
          id: dbAttempt.id,
          userId: dbAttempt.userId,
          quizId: dbAttempt.quizId,
          quizTitleEn: dbAttempt.quiz.titleEn,
          quizTitleHi: dbAttempt.quiz.titleHi || "",
          subject: dbAttempt.quiz.subject,
          passingPercent: dbAttempt.quiz.passingPercent,
          score: dbAttempt.score,
          total: dbAttempt.total,
          percentage: dbAttempt.percentage,
          passed: dbAttempt.passed,
          correctCount,
          wrongCount,
          skippedCount,
          timeSpentSeconds: Math.round(
            ((dbAttempt.finishedAt ? dbAttempt.finishedAt.getTime() : Date.now()) - dbAttempt.startedAt.getTime()) / 1000
          ),
          answers,
          startedAt: dbAttempt.startedAt.toISOString(),
          finishedAt: dbAttempt.finishedAt ? dbAttempt.finishedAt.toISOString() : new Date().toISOString(),
        };
      }
    } catch {
      markDbStatus(false);
    }
  }

  return globalStore.attemptsStore!.get(attemptId) || null;
}

export async function getDashboardStats(userId = "creator-admin-001") {
  const allQuizzes = Array.from(globalStore.quizzesStore!.values());
  const myQuizzes = allQuizzes.filter((q) => q.creatorId === userId);

  return {
    createdQuizzesCount: myQuizzes.length,
    totalTaken: 12,
    avgScore: 78,
    certificatesEarned: 3,
    myQuizzes,
    attemptedQuizzes: allQuizzes.slice(0, 3),
    certificates: [
      {
        id: "cert-001",
        quizTitle: "World Map (Global Geography)",
        certificateCode: "CERT-WM-2026-001",
        issuedAt: "2026-11-18T14:30:00.000Z",
        score: 22,
        total: 25,
      },
      {
        id: "cert-002",
        quizTitle: "Static General Knowledge Comprehensive",
        certificateCode: "CERT-GK-2026-002",
        issuedAt: "2026-11-19T10:00:00.000Z",
        score: 45,
        total: 50,
      },
      {
        id: "cert-003",
        quizTitle: "Indian Modern History - National Movement",
        certificateCode: "CERT-MH-2026-003",
        issuedAt: "2026-11-20T16:00:00.000Z",
        score: 9,
        total: 10,
      },
    ],
  };
}

export async function getFeaturedOrganizations(): Promise<SeedOrganization[]> {
  if (isDbAvailable()) {
    try {
      const orgs = await prisma.organization.findMany({
        where: { status: "APPROVED" },
      });
      if (orgs && orgs.length > 0) {
        return orgs.map((o) => ({
          id: o.id,
          name: o.name,
          slug: o.slug,
          logo: o.logo,
          description: o.description || "",
          status: o.status as "APPROVED",
          createdById: o.createdById,
        }));
      }
    } catch {
      markDbStatus(false);
    }
  }

  const orgs = Array.from(globalStore.organizationsStore!.values());
  if (orgs.length > 0) return orgs;
  return [SEED_ORGANIZATION];
}

export async function createCertificate(
  attemptId: string,
  recipientName = "Quiz Mania Learner",
  baseUrl = "https://quizzylearn.com"
): Promise<CertificateRecord> {
  const attempt = await getAttemptById(attemptId);
  if (!attempt) {
    throw new Error("Attempt not found");
  }

  if (!attempt.passed) {
    throw new Error("Certificate can only be issued for passed attempts");
  }

  // Check if certificate already exists for this attempt
  const existing = Array.from(globalStore.certificatesStore!.values()).find(
    (c) => c.attemptId === attemptId
  );
  if (existing) {
    return existing;
  }

  // Generate code matching QZ-2026-XXXXX
  const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  const certificateCode = `QZ-2026-${randomSuffix}`;
  const certificateId = `cert-${Date.now()}-${randomSuffix}`;
  const now = new Date().toISOString();
  const qrUrl = `${baseUrl}/verify/${certificateCode}`;

  const certRecord: CertificateRecord = {
    id: certificateId,
    attemptId: attempt.id,
    userId: attempt.userId,
    recipientName,
    quizId: attempt.quizId,
    quizTitle: attempt.quizTitleEn,
    organizationName: "Vijay Classes",
    score: attempt.score,
    total: attempt.total,
    percentage: attempt.percentage,
    certificateCode,
    qrUrl,
    issuedAt: now,
  };

  if (isDbAvailable()) {
    try {
      await prisma.certificate.create({
        data: {
          id: certificateId,
          attemptId: attempt.id,
          userId: attempt.userId,
          quizId: attempt.quizId,
          certificateCode,
          qrUrl,
          issuedAt: new Date(now),
        },
      });
    } catch {
      markDbStatus(false);
    }
  }

  globalStore.certificatesStore!.set(certificateId, certRecord);
  return certRecord;
}

export async function getCertificateById(idOrCode: string): Promise<CertificateRecord | null> {
  if (isDbAvailable()) {
    try {
      const dbCert = await prisma.certificate.findFirst({
        where: {
          OR: [{ id: idOrCode }, { certificateCode: idOrCode }],
        },
        include: {
          attempt: true,
          quiz: true,
          user: true,
        },
      });

      if (dbCert) {
        return {
          id: dbCert.id,
          attemptId: dbCert.attemptId,
          userId: dbCert.userId,
          recipientName: dbCert.user?.name || "Quiz Mania Learner",
          quizId: dbCert.quizId,
          quizTitle: dbCert.quiz.titleEn,
          organizationName: "Vijay Classes",
          score: dbCert.attempt.score,
          total: dbCert.attempt.total,
          percentage: dbCert.attempt.percentage,
          certificateCode: dbCert.certificateCode,
          qrUrl: dbCert.qrUrl || `/verify/${dbCert.certificateCode}`,
          issuedAt: dbCert.issuedAt.toISOString(),
        };
      }
    } catch {
      markDbStatus(false);
    }
  }

  // Search in memory
  if (globalStore.certificatesStore!.has(idOrCode)) {
    return globalStore.certificatesStore!.get(idOrCode)!;
  }

  const byCode = Array.from(globalStore.certificatesStore!.values()).find(
    (c) => c.certificateCode === idOrCode
  );
  return byCode || null;
}

export async function verifyCertificate(code: string): Promise<{
  valid: boolean;
  certificate?: CertificateRecord;
  message?: string;
}> {
  const cert = await getCertificateById(code);
  if (cert) {
    return { valid: true, certificate: cert };
  }
  return { valid: false, message: "Invalid certificate code. No record exists on Quiz Mania." };
}

export async function registerOrganization(data: {
  name: string;
  description: string;
  logo?: string | null;
  email: string;
  createdById?: string;
}): Promise<OrganizationRecord> {
  const id = `org-${Date.now()}`;
  const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const orgRecord: OrganizationRecord = {
    id,
    name: data.name,
    slug: slug || `org-${Date.now()}`,
    description: data.description,
    logo: data.logo || null,
    email: data.email,
    status: "PENDING",
    createdById: data.createdById || "user-learner-1",
    createdAt: new Date().toISOString(),
    members: [{ id: `mem-${Date.now()}`, email: data.email, role: "ADMIN", joinedAt: new Date().toISOString() }],
  };

  if (isDbAvailable()) {
    try {
      await prisma.organization.create({
        data: {
          id: orgRecord.id,
          name: orgRecord.name,
          slug: orgRecord.slug,
          description: orgRecord.description,
          logo: orgRecord.logo,
          status: "PENDING",
          createdById: orgRecord.createdById,
        },
      });
    } catch {
      markDbStatus(false);
    }
  }

  globalStore.organizationsStore!.set(id, orgRecord);
  return orgRecord;
}

export async function updateOrganizationStatus(
  id: string,
  status: "APPROVED" | "REJECTED" | "PENDING"
): Promise<OrganizationRecord | null> {
  const org = globalStore.organizationsStore!.get(id);
  if (!org) return null;

  org.status = status;
  if (isDbAvailable()) {
    try {
      await prisma.organization.update({
        where: { id },
        data: { status },
      });
    } catch {
      markDbStatus(false);
    }
  }

  return org;
}

export async function updateQuizStatus(
  id: string,
  status: "PUBLISHED" | "DRAFT"
): Promise<QuizWithQuestions | null> {
  return await updateQuiz(id, { status });
}

export async function getAdminOverview() {
  const allOrgs = Array.from(globalStore.organizationsStore!.values());
  const allQuizzes = Array.from(globalStore.quizzesStore!.values());

  return {
    organizations: allOrgs,
    pendingOrganizations: allOrgs.filter((o) => o.status === "PENDING"),
    approvedOrganizations: allOrgs.filter((o) => o.status === "APPROVED"),
    quizzes: allQuizzes,
    pendingQuizzes: allQuizzes.filter((q) => q.status === "DRAFT"),
    publishedQuizzes: allQuizzes.filter((q) => q.status === "PUBLISHED"),
    users: globalStore.usersStore || [],
    feedbacks: (globalStore.feedbacksStore as SeedFeedback[]) || [],
  };
}

export async function inviteOrganizationMember(orgId: string, email: string) {
  const org = globalStore.organizationsStore!.get(orgId);
  if (!org) throw new Error("Organization not found");

  if (!org.members) org.members = [];
  const newMember: OrganizationMember = {
    id: `mem-${Date.now()}`,
    email,
    role: "MEMBER",
    joinedAt: new Date().toISOString(),
  };
  org.members.push(newMember);
  return newMember;
}

