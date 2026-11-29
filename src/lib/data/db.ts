import { randomBytes } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma, isDbAvailable, markDbStatus } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import {
  SEED_QUIZZES,
  SEED_ORGANIZATION,
  SeedQuiz,
  SeedOrganization,
  SeedFeedback,
} from "./seed-data";
import { QuizCreateFormValues, QuestionFormValues } from "@/lib/validations/quiz";
import { MAX_QUIZ_ATTEMPTS } from "@/lib/security/quiz-attempt-session";

export interface QuizFilterParams {
  search?: string;
  subject?: string;
  language?: string;
  sort?: "newest" | "oldest";
  partnerOnly?: boolean;
  isChallenge?: boolean;
  creatorId?: string;
  includeDrafts?: boolean;
  includeAllApprovals?: boolean;
  approvalStatus?: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  summaryOnly?: boolean;
}

export interface QuizWithQuestions extends SeedQuiz {
  instructions?: string;
  negativeMarking?: boolean;
  negativeMarksPerWrong?: number;
  certificateEnabled?: boolean;
  approvalStatus?: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  rejectionReason?: string | null;
  maxMarks?: number;
  creatorName?: string;
  organizationName?: string | null;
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
  submissionKey?: string;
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

export class AttemptLimitReachedError extends Error {
  constructor() {
    super(`You have reached the limit of ${MAX_QUIZ_ATTEMPTS} attempts for this quiz.`);
    this.name = "AttemptLimitReachedError";
  }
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
  purpose?: string;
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
  usersStore?: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
    status?: string;
    orgId?: string | null;
  }>;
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
    { id: "user-creator-1", name: "Vijay Classes Faculty", email: "faculty@vijayclasses.com", role: "CREATOR", createdAt: "2026-11-10T00:00:00.000Z" },
    { id: "user-learner-1", name: "Rahul Sharma", email: "rahul@example.com", role: "LEARNER", createdAt: "2026-11-15T00:00:00.000Z" },
    { id: "user-learner-2", name: "Priya Patel", email: "priya@example.com", role: "LEARNER", createdAt: "2026-11-16T00:00:00.000Z" },
  ];
}

if (!globalStore.attemptsStore) {
  globalStore.attemptsStore = new Map<string, AttemptRecord>();
  globalStore.attemptsStore.set("attempt-demo-1", {
    id: "attempt-demo-1",
    userId: "user-learner-1",
    quizId: "quiz-world-map",
    quizTitleEn: "World Map (Global Geography)",
    quizTitleHi: "विश्व मानचित्र (वैश्विक भूगोल)",
    subject: "World Map",
    passingPercent: 50,
    score: 2,
    total: 3,
    percentage: 67,
    passed: true,
    correctCount: 2,
    wrongCount: 1,
    skippedCount: 0,
    timeSpentSeconds: 185,
    startedAt: "2026-11-22T10:00:00.000Z",
    finishedAt: "2026-11-22T10:03:05.000Z",
    answers: [
      {
        questionId: "q-wm-1",
        questionTextEn: "Which ocean is the largest and deepest on Earth?",
        questionTextHi: "पृथ्वी पर सबसे बड़ा और सबसे गहरा महासागर कौन सा है?",
        options: [
          { textEn: "Atlantic Ocean", textHi: "अटलांटिक महासागर" },
          { textEn: "Pacific Ocean", textHi: "प्रशांत महासागर" },
          { textEn: "Indian Ocean", textHi: "हिंद महासागर" },
          { textEn: "Arctic Ocean", textHi: "आर्कटिक महासागर" },
        ],
        selectedIndex: 1,
        selectedOptionText: "Pacific Ocean",
        correctIndex: 1,
        correctOptionText: "Pacific Ocean",
        isCorrect: true,
        marksAwarded: 1,
        explanation: "The Pacific Ocean covers about one-third of Earth's surface and reaches the Mariana Trench.",
      },
      {
        questionId: "q-wm-2",
        questionTextEn: "Which strait separates Asia from North America?",
        questionTextHi: "एशिया को उत्तरी अमेरिका से कौन सी जलसंधि अलग करती है?",
        options: [
          { textEn: "Strait of Gibraltar", textHi: "जिब्राल्टर जलसंधि" },
          { textEn: "Bering Strait", textHi: "बेरिंग जलसंधि" },
          { textEn: "Palk Strait", textHi: "पाक जलसंधि" },
          { textEn: "Strait of Hormuz", textHi: "होर्मुज जलसंधि" },
        ],
        selectedIndex: 0,
        selectedOptionText: "Strait of Gibraltar",
        correctIndex: 1,
        correctOptionText: "Bering Strait",
        isCorrect: false,
        marksAwarded: 0,
        explanation: "The Bering Strait lies between Russia (Asia) and Alaska (North America).",
      },
      {
        questionId: "q-wm-3",
        questionTextEn: "Which continent has the highest number of countries?",
        questionTextHi: "किस महाद्वीप में देशों की संख्या सबसे अधिक है?",
        options: [
          { textEn: "Asia", textHi: "एशिया" },
          { textEn: "Europe", textHi: "यूरोप" },
          { textEn: "Africa", textHi: "अफ्रीका" },
          { textEn: "South America", textHi: "दक्षिण अमेरिका" },
        ],
        selectedIndex: 2,
        selectedOptionText: "Africa",
        correctIndex: 2,
        correctOptionText: "Africa",
        isCorrect: true,
        marksAwarded: 1,
        explanation: "Africa has 54 sovereign countries, the highest among all continents.",
      },
    ],
  });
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
          ...(params.approvalStatus
            ? { approvalStatus: params.approvalStatus }
            : !params.includeAllApprovals && !params.creatorId
            ? { approvalStatus: "APPROVED" }
            : {}),
          ...(params.subject &&
          params.subject !== "All" &&
          params.subject !== "Open now" &&
          params.subject !== "Upcoming" &&
          params.subject !== "Rewards"
            ? { subject: { equals: params.subject.trim(), mode: "insensitive" } }
            : {}),
          ...(params.subject === "Rewards" || params.isChallenge ? { isChallenge: true } : {}),
          ...(params.partnerOnly
            ? { OR: [{ isPartner: true }, { orgId: { not: null } }] }
            : {}),
          ...(params.creatorId ? { creatorId: params.creatorId } : {}),
        },
        include: {
          organization: { select: { name: true } },
          creator: { select: { name: true } },
          ...(params.summaryOnly
            ? { _count: { select: { questions: true } } }
            : { questions: true }),
        },
        orderBy: {
          createdAt: params.sort === "oldest" ? "asc" : "desc",
        },
      });

      if (dbQuizzes) {
        let filtered: QuizWithQuestions[] = dbQuizzes.map((q) => {
          const raw = q as typeof q & {
            questions?: Array<{
              id: string;
              textEn: string;
              textHi: string | null;
              options: unknown;
              correctIndex: number;
              marks: number;
              explanation: string | null;
            }>;
            _count?: { questions?: number };
          };
          const qList = Array.isArray(raw.questions) ? raw.questions : [];
          const qCount =
            typeof raw._count?.questions === "number"
              ? raw._count.questions
              : qList.length;
          return {
          id: q.id,
          titleEn: q.titleEn,
          titleHi: q.titleHi || "",
          descriptionEn: q.descriptionEn,
          descriptionHi: q.descriptionHi || "",
          instructions: q.instructions || "",
          subject: q.subject,
          language: q.language as "EN" | "HI" | "BOTH",
          durationMinutes: q.durationMinutes,
          totalQuestions: qCount || 20,
          passingPercent: q.passingPercent,
          maxMarks: q.maxMarks ?? (qList.length > 0 ? qList.reduce((acc, item) => acc + (item.marks || 1), 0) : qCount || 20),
          negativeMarking: q.negativeMarking,
          negativeMarksPerWrong: q.negativeMarksPerWrong,
          certificateEnabled: q.certificateEnabled,
          approvalStatus: q.approvalStatus as "PENDING_APPROVAL" | "APPROVED" | "REJECTED",
          rejectionReason: q.rejectionReason,
          startAt: q.startAt ? q.startAt.toISOString() : null,
          endAt: q.endAt ? q.endAt.toISOString() : null,
          isChallenge: q.isChallenge,
          isPartner: q.isPartner,
          status: q.status as "PUBLISHED" | "DRAFT",
          creatorId: q.creatorId,
          creatorName: q.creator?.name || "Quiz Mania Educator",
          orgId: q.orgId,
          organizationName: q.organization?.name || null,
          createdAt: q.createdAt.toISOString(),
          questions: qList.map((quest) => ({
            id: quest.id,
            textEn: quest.textEn,
            textHi: quest.textHi || "",
            options: (quest.options as unknown as QuestionFormValues["options"]) || [],
            correctIndex: quest.correctIndex,
            marks: quest.marks,
            explanation: quest.explanation || "",
          })),
        };
        });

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
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Prisma query failed, falling back to memory store", err);
    }
  }

  let quizzes = Array.from(globalStore.quizzesStore!.values());

  if (!params.includeDrafts) {
    quizzes = quizzes.filter((q) => q.status === "PUBLISHED");
  }

  if (params.approvalStatus) {
    quizzes = quizzes.filter((q) => (q.approvalStatus || "APPROVED") === params.approvalStatus);
  } else if (!params.includeAllApprovals && !params.creatorId) {
    quizzes = quizzes.filter((q) => (q.approvalStatus || "APPROVED") === "APPROVED");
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

  if (params.subject && params.subject !== "All" && params.subject !== "Open now" && params.subject !== "Upcoming" && params.subject !== "Rewards") {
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
    quizzes = quizzes.filter((q) => q.isPartner || Boolean(q.orgId));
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
          creator: { select: { name: true } },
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
          instructions: dbQuiz.instructions || "",
          subject: dbQuiz.subject,
          language: dbQuiz.language as "EN" | "HI" | "BOTH",
          durationMinutes: dbQuiz.durationMinutes,
          totalQuestions: dbQuiz.questions.length,
          passingPercent: dbQuiz.passingPercent,
          maxMarks: dbQuiz.maxMarks ?? (dbQuiz.questions.reduce((acc, q) => acc + (q.marks || 1), 0) || dbQuiz.questions.length),
          negativeMarking: dbQuiz.negativeMarking,
          negativeMarksPerWrong: dbQuiz.negativeMarksPerWrong,
          certificateEnabled: dbQuiz.certificateEnabled,
          approvalStatus: dbQuiz.approvalStatus as "PENDING_APPROVAL" | "APPROVED" | "REJECTED",
          rejectionReason: dbQuiz.rejectionReason,
          startAt: dbQuiz.startAt ? dbQuiz.startAt.toISOString() : null,
          endAt: dbQuiz.endAt ? dbQuiz.endAt.toISOString() : null,
          isChallenge: dbQuiz.isChallenge,
          isPartner: dbQuiz.isPartner,
          status: dbQuiz.status as "PUBLISHED" | "DRAFT",
          creatorId: dbQuiz.creatorId,
          creatorName: dbQuiz.creator?.name || "Quiz Mania Educator",
          orgId: dbQuiz.orgId,
          organizationName: dbQuiz.organization?.name || null,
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
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Prisma query failed, falling back to memory store", err);
    }
  }

  return globalStore.quizzesStore!.get(id) || null;
}

export async function createQuiz(
  data: QuizCreateFormValues & { approvalStatus?: "PENDING_APPROVAL" | "APPROVED" | "REJECTED"; orgId?: string | null },
  creatorId = "creator-admin-001"
): Promise<QuizWithQuestions> {
  if (process.env.NODE_ENV === "production" && !isDbAvailable()) {
    throw new Error("Quiz storage is unavailable.");
  }

  const quizId = `quiz-${Date.now()}`;
  const now = new Date().toISOString();

  const formattedQuestions: QuestionFormValues[] = data.questions.map((q, idx) => ({
    ...q,
    id: q.id || `q-${quizId}-${idx + 1}`,
  }));

  const maxMarks = formattedQuestions.reduce((acc, q) => acc + (q.marks || 1), 0);

  const newQuiz: QuizWithQuestions = {
    id: quizId,
    titleEn: data.titleEn,
    titleHi: data.titleHi || "",
    descriptionEn: data.descriptionEn,
    descriptionHi: data.descriptionHi || "",
    instructions: data.instructions || "",
    subject: data.subject,
    language: data.language,
    durationMinutes: data.durationMinutes,
    totalQuestions: formattedQuestions.length,
    passingPercent: data.passingPercent,
    maxMarks,
    negativeMarking: Boolean(data.negativeMarking),
    negativeMarksPerWrong: Number(data.negativeMarksPerWrong || 0),
    certificateEnabled: data.certificateEnabled !== false,
    approvalStatus: data.approvalStatus || "APPROVED",
    rejectionReason: null,
    startAt: data.startAt || null,
    endAt: data.endAt || null,
    isChallenge: data.isChallenge,
    isPartner: data.isPartner,
    status: data.status,
    creatorId,
    orgId: data.orgId ?? null,
    organizationName: data.orgId
      ? globalStore.organizationsStore?.get(data.orgId)?.name || null
      : null,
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
          instructions: newQuiz.instructions,
          subject: newQuiz.subject,
          language: newQuiz.language,
          durationMinutes: newQuiz.durationMinutes,
          passingPercent: newQuiz.passingPercent,
          maxMarks,
          negativeMarking: Boolean(newQuiz.negativeMarking),
          negativeMarksPerWrong: Number(newQuiz.negativeMarksPerWrong || 0),
          certificateEnabled: newQuiz.certificateEnabled !== false,
          approvalStatus: newQuiz.approvalStatus || "APPROVED",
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
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Quiz creation failed", err);
      if (process.env.NODE_ENV === "production") throw err;
    }
  }

  globalStore.quizzesStore!.set(quizId, newQuiz);
  return newQuiz;
}

export async function updateQuiz(
  id: string,
  data: Partial<QuizCreateFormValues> & {
    approvalStatus?: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
    rejectionReason?: string | null;
    orgId?: string | null;
  }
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
    organizationName:
      data.orgId !== undefined
        ? data.orgId
          ? globalStore.organizationsStore?.get(data.orgId)?.name || null
          : null
        : existing.organizationName,
    totalQuestions: updatedQuestions.length,
    maxMarks: updatedQuestions.reduce((acc, q) => acc + (q.marks || 1), 0),
    questions: updatedQuestions,
  };

  if (process.env.NODE_ENV === "production" && !isDbAvailable()) {
    throw new Error("Quiz storage is unavailable.");
  }

  if (isDbAvailable()) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.quiz.update({
          where: { id },
          data: {
            ...(data.titleEn ? { titleEn: data.titleEn } : {}),
            ...(data.titleHi !== undefined ? { titleHi: data.titleHi } : {}),
            ...(data.descriptionEn ? { descriptionEn: data.descriptionEn } : {}),
            ...(data.descriptionHi !== undefined ? { descriptionHi: data.descriptionHi } : {}),
            ...(data.instructions !== undefined ? { instructions: data.instructions } : {}),
            ...(data.subject ? { subject: data.subject } : {}),
            ...(data.language ? { language: data.language } : {}),
            ...(data.durationMinutes ? { durationMinutes: data.durationMinutes } : {}),
            ...(data.passingPercent ? { passingPercent: data.passingPercent } : {}),
            ...(data.negativeMarking !== undefined ? { negativeMarking: data.negativeMarking } : {}),
            ...(data.negativeMarksPerWrong !== undefined ? { negativeMarksPerWrong: data.negativeMarksPerWrong } : {}),
            ...(data.certificateEnabled !== undefined ? { certificateEnabled: data.certificateEnabled } : {}),
            ...(data.startAt !== undefined ? { startAt: data.startAt ? new Date(data.startAt) : null } : {}),
            ...(data.endAt !== undefined ? { endAt: data.endAt ? new Date(data.endAt) : null } : {}),
            ...(data.approvalStatus ? { approvalStatus: data.approvalStatus } : {}),
            ...(data.rejectionReason !== undefined ? { rejectionReason: data.rejectionReason } : {}),
            ...(data.status ? { status: data.status } : {}),
            ...(data.isChallenge !== undefined ? { isChallenge: data.isChallenge } : {}),
            ...(data.isPartner !== undefined ? { isPartner: data.isPartner } : {}),
            ...(data.orgId !== undefined ? { orgId: data.orgId } : {}),
            ...(data.questions ? { maxMarks: updated.maxMarks } : {}),
          },
        });

        if (data.questions) {
          await tx.question.deleteMany({ where: { quizId: id } });
          if (updatedQuestions.length > 0) {
            await tx.question.createMany({
              data: updatedQuestions.map((question) => ({
                id: question.id!,
                quizId: id,
                textEn: question.textEn,
                textHi: question.textHi,
                options: question.options as Prisma.InputJsonValue,
                correctIndex: question.correctIndex,
                marks: question.marks,
                explanation: question.explanation,
              })),
            });
          }
        }
      });
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Quiz update failed", err);
      if (process.env.NODE_ENV === "production") throw err;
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
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Prisma query failed, falling back to memory store", err);
    }
  }

  globalStore.quizzesStore!.set(quizId, updated);
  return updated;
}

export async function createAttempt(input: {
  quizId: string;
  userId?: string;
  userAnswers: Array<{ questionId: string; selectedIndex: number | null }>;
  submissionKey?: string;
  timeSpentSeconds?: number;
  startedAt?: string;
}): Promise<AttemptRecord> {
  const quiz = await getQuizById(input.quizId);
  if (!quiz) {
    throw new Error("Quiz not found");
  }

  const userId = input.userId || "learner-default-001";
  const nowDate = new Date();
  const now = nowDate.toISOString();
  const startedAt = input.startedAt || now;
  const localDuplicate = input.submissionKey
    ? Array.from(globalStore.attemptsStore!.values()).find(
        (attempt) => attempt.submissionKey === input.submissionKey
      )
    : undefined;
  if (localDuplicate) return localDuplicate;

  let score = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  const total = quiz.questions.reduce((acc, q) => acc + (q.marks || 1), 0) || quiz.questions.length;
  const negPenalty = quiz.negativeMarking ? Number(quiz.negativeMarksPerWrong || 0) : 0;

  const answerMap = new Map<string, number | null>();
  input.userAnswers.forEach((ans) => {
    answerMap.set(ans.questionId, ans.selectedIndex);
  });

  const detailedAnswers: AttemptAnswerDetail[] = quiz.questions.map((quest) => {
    const selected = answerMap.has(quest.id || "") ? answerMap.get(quest.id || "")! : null;
    const isAnswered = selected !== null && selected !== undefined;
    const isCorrect = isAnswered && selected === quest.correctIndex;
    const qMarks = quest.marks || 1;
    let marksAwarded = 0;

    if (!isAnswered) {
      skippedCount++;
    } else if (isCorrect) {
      correctCount++;
      marksAwarded = qMarks;
      score += qMarks;
    } else {
      wrongCount++;
      marksAwarded = negPenalty > 0 ? -negPenalty : 0;
      score -= negPenalty;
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
      marksAwarded,
      explanation: quest.explanation || "No explanation provided.",
    };
  });

  const clampedScore = Math.round(score * 100) / 100;
  const percentage = total > 0 ? Math.max(0, Math.round((clampedScore / total) * 100 * 10) / 10) : 0;
  const passed = percentage >= (quiz.passingPercent || 40);

  // Server-side timer validation: compute elapsed seconds from startedAt, capped at duration + 60s grace
  let computedSeconds = input.timeSpentSeconds || 0;
  if (input.startedAt) {
    const elapsed = Math.max(0, Math.round((nowDate.getTime() - new Date(input.startedAt).getTime()) / 1000));
    const maxAllowed = (quiz.durationMinutes || 30) * 60 + 60;
    computedSeconds = Math.min(elapsed, maxAllowed);
  }

  const attemptId = `attempt-${randomBytes(12).toString("hex")}`;

  const attemptRecord: AttemptRecord = {
    id: attemptId,
    submissionKey: input.submissionKey,
    userId,
    quizId: quiz.id,
    quizTitleEn: quiz.titleEn,
    quizTitleHi: quiz.titleHi,
    subject: quiz.subject,
    passingPercent: quiz.passingPercent,
    score: clampedScore,
    total,
    percentage,
    passed,
    correctCount,
    wrongCount,
    skippedCount,
    timeSpentSeconds: computedSeconds,
    answers: detailedAnswers,
    startedAt,
    finishedAt: now,
  };
  const answersJson: Prisma.InputJsonValue = JSON.parse(
    JSON.stringify(detailedAnswers)
  );

  if (process.env.NODE_ENV === "production" && !isDbAvailable()) {
    throw new Error("Attempt storage is unavailable.");
  }

  if (isDbAvailable()) {
    try {
      let saved: { id: string; created: boolean } | undefined;
      for (let retry = 0; retry < 3 && !saved; retry++) {
        try {
          saved = await prisma.$transaction(
            async (tx) => {
              if (input.submissionKey) {
                const existing = await tx.attempt.findUnique({
                  where: { submissionKey: input.submissionKey },
                  select: { id: true },
                });
                if (existing) return { id: existing.id, created: false };
              }

              const attemptsUsed = await tx.attempt.count({
                where: { userId, quizId: quiz.id },
              });
              if (attemptsUsed >= MAX_QUIZ_ATTEMPTS) {
                throw new AttemptLimitReachedError();
              }

              await tx.attempt.create({
                data: {
                  id: attemptId,
                  submissionKey: input.submissionKey,
                  userId,
                  quizId: quiz.id,
                  score: clampedScore,
                  total,
                  percentage,
                  passed,
                  timeSpentSeconds: computedSeconds,
                  answers: answersJson,
                  startedAt: new Date(startedAt),
                  finishedAt: new Date(now),
                },
              });
              return { id: attemptId, created: true };
            },
            { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
          );
        } catch (error) {
          const retryableConflict =
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2034";
          if (retryableConflict && retry < 2) continue;
          throw error;
        }
      }
      if (!saved) throw new Error("Unable to persist attempt after transaction retries.");
      if (!saved.created) {
        const existing = await getAttemptById(saved.id);
        if (existing) return existing;
        throw new Error("The existing attempt could not be loaded.");
      }
    } catch (err) {
      if (err instanceof AttemptLimitReachedError) throw err;
      if (
        input.submissionKey &&
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        const existing = await prisma.attempt.findUnique({
          where: { submissionKey: input.submissionKey },
          select: { id: true },
        });
        if (existing) {
          const attempt = await getAttemptById(existing.id);
          if (attempt) return attempt;
        }
      }
      markDbStatus(false, err);
      logger.traceError("DB", "Attempt persistence failed", err);
      if (process.env.NODE_ENV === "production") throw err;
    }
  } else {
    const attemptsUsed = Array.from(globalStore.attemptsStore!.values()).filter(
      (attempt) => attempt.userId === userId && attempt.quizId === quiz.id
    ).length;
    if (attemptsUsed >= MAX_QUIZ_ATTEMPTS) throw new AttemptLimitReachedError();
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
          submissionKey: dbAttempt.submissionKey || undefined,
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
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Prisma query failed, falling back to memory store", err);
    }
  }

  return globalStore.attemptsStore!.get(attemptId) || null;
}

export async function getDashboardStats(userId = "creator-admin-001") {
  const allQuizzes = Array.from(globalStore.quizzesStore!.values());
  const myQuizzes = allQuizzes.filter((q) => q.creatorId === userId);

  const allAttempts = Array.from(globalStore.attemptsStore!.values());
  const userAttempts = allAttempts
    .filter((a) => a.userId === userId)
    .sort((a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime());

  const totalTaken = userAttempts.length;
  const avgScore =
    totalTaken > 0
      ? Math.round(userAttempts.reduce((acc, a) => acc + a.percentage, 0) / totalTaken)
      : 0;
  const passedCount = userAttempts.filter((a) => a.passed).length;
  const totalCorrect = userAttempts.reduce((acc, a) => acc + a.correctCount, 0);
  const totalWrong = userAttempts.reduce((acc, a) => acc + a.wrongCount, 0);

  return {
    createdQuizzesCount: myQuizzes.length,
    totalTaken,
    avgScore,
    passedCount,
    totalCorrect,
    totalWrong,
    certificatesEarned: passedCount,
    myQuizzes,
    attemptRecords: userAttempts,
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
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Prisma query failed, falling back to memory store", err);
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
  if (process.env.NODE_ENV === "production" && !isDbAvailable()) {
    throw new Error("Certificate storage is unavailable.");
  }

  const attempt = await getAttemptById(attemptId);
  if (!attempt) {
    throw new Error("Attempt not found");
  }

  if (!attempt.passed) {
    throw new Error("Certificate can only be issued for passed attempts");
  }

  const quiz = await getQuizById(attempt.quizId);
  if (quiz && quiz.certificateEnabled === false) {
    throw new Error("Certificates are disabled for this quiz.");
  }

  // Check if certificate already exists for this attempt
  const existing = Array.from(globalStore.certificatesStore!.values()).find(
    (c) => c.attemptId === attemptId
  );
  if (existing) {
    return existing;
  }

  // Generate high-entropy 12-char hex code to prevent enumeration (QM-2026-XXXXXXXXXXXX)
  const randomSuffix = randomBytes(6).toString("hex").toUpperCase();
  const certificateCode = `QM-2026-${randomSuffix}`;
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
    organizationName:
      quiz?.organizationName ||
      (quiz?.orgId
        ? globalStore.organizationsStore?.get(quiz.orgId)?.name
        : null) ||
      "Quiz Mania",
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
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Certificate creation failed", err);
      if (process.env.NODE_ENV === "production") throw err;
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
          quiz: { include: { organization: { select: { name: true } } } },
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
          organizationName: dbCert.quiz.organization?.name || "Quiz Mania",
          score: dbCert.attempt.score,
          total: dbCert.attempt.total,
          percentage: dbCert.attempt.percentage,
          certificateCode: dbCert.certificateCode,
          qrUrl: dbCert.qrUrl || `/verify/${dbCert.certificateCode}`,
          issuedAt: dbCert.issuedAt.toISOString(),
        };
      }
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Prisma query failed, falling back to memory store", err);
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
  purpose?: string;
  logo?: string | null;
  email: string;
  createdById?: string;
}): Promise<OrganizationRecord> {
  if (process.env.NODE_ENV === "production" && !isDbAvailable()) {
    throw new Error("Organization storage is unavailable.");
  }

  const id = `org-${Date.now()}`;
  const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const orgRecord: OrganizationRecord = {
    id,
    name: data.name,
    slug: slug || `org-${Date.now()}`,
    description: data.description,
    purpose: data.purpose,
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
          purpose: orgRecord.purpose,
          logo: orgRecord.logo,
          status: "PENDING",
          createdById: orgRecord.createdById,
        },
      });
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Organization registration failed", err);
      if (process.env.NODE_ENV === "production") throw err;
    }
  }

  globalStore.organizationsStore!.set(id, orgRecord);
  return orgRecord;
}

export async function updateOrganizationStatus(
  id: string,
  status: "APPROVED" | "REJECTED" | "PENDING"
): Promise<OrganizationRecord | null> {
  if (process.env.NODE_ENV === "production" && !isDbAvailable()) {
    throw new Error("Organization storage is unavailable.");
  }

  let org = globalStore.organizationsStore!.get(id);
  if (isDbAvailable()) {
    try {
      const databaseOrg = await prisma.$transaction(async (tx) => {
        const organization = await tx.organization.update({
          where: { id },
          data: { status },
          select: {
            id: true,
            name: true,
            slug: true,
            logo: true,
            description: true,
            purpose: true,
            createdById: true,
            createdAt: true,
          },
        });

        if (status === "APPROVED") {
          await tx.user.update({
            where: { id: organization.createdById },
            data: { role: "CREATOR", orgId: id },
          });
        } else {
          await tx.user.updateMany({
            where: { orgId: id, role: "CREATOR" },
            data: { role: "LEARNER" },
          });
        }
        return organization;
      });
      org = org || {
        id: databaseOrg.id,
        name: databaseOrg.name,
        slug: databaseOrg.slug,
        logo: databaseOrg.logo,
        description: databaseOrg.description || "",
        purpose: databaseOrg.purpose || undefined,
        status,
        createdById: databaseOrg.createdById,
        createdAt: databaseOrg.createdAt.toISOString(),
      };
    } catch (err) {
      markDbStatus(false, err);
      logger.traceError("DB", "Organization approval update failed", err);
      if (process.env.NODE_ENV === "production") throw err;
      if (!org) return null;
    }
  } else if (!org) {
    return null;
  }

  if (!org) return null;
  org.status = status;
  const creator = globalStore.usersStore?.find((user) => user.id === org.createdById);
  if (creator) {
    creator.role = status === "APPROVED" ? "CREATOR" : "LEARNER";
    if (status === "APPROVED") creator.orgId = id;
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

