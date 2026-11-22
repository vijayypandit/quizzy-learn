import { z } from "zod";

export const SUBJECT_OPTIONS = [
  "Biology",
  "Current Affairs",
  "General",
  "Geography",
  "GK",
  "History",
  "Polity",
  "World Map",
] as const;

export const QuestionOptionSchema = z.object({
  id: z.string().optional(),
  textEn: z.string().min(1, "Option text in English is required"),
  textHi: z.string().optional().default(""),
});

export const QuestionSchema = z.object({
  id: z.string().optional(),
  textEn: z.string().min(1, "Question text in English is required"),
  textHi: z.string().optional().default(""),
  options: z
    .array(QuestionOptionSchema)
    .length(4, "Each question must have exactly 4 options"),
  correctIndex: z
    .number()
    .min(0, "Please select a correct answer")
    .max(3, "Correct answer index must be between 0 and 3"),
  marks: z.number().min(1, "Marks must be at least 1").default(1),
  explanation: z.string().optional().default(""),
});

export const QuizBasicSchema = z.object({
  titleEn: z.string().min(1, "Quiz title in English is required"),
  titleHi: z.string().optional().default(""),
  descriptionEn: z.string().min(1, "Description in English is required"),
  descriptionHi: z.string().optional().default(""),
  subject: z.enum(SUBJECT_OPTIONS, {
    message: "Please select a valid subject",
  }),
  language: z.enum(["EN", "HI", "BOTH"]).default("EN"),
  durationMinutes: z.coerce
    .number()
    .min(1, "Duration must be at least 1 minute")
    .max(180, "Duration cannot exceed 180 minutes")
    .default(30),
  passingPercent: z.coerce
    .number()
    .min(1, "Passing percentage must be at least 1%")
    .max(100, "Passing percentage cannot exceed 100%")
    .default(40),
  startAt: z.string().nullable().optional(),
  endAt: z.string().nullable().optional(),
  isChallenge: z.boolean().default(false),
  isPartner: z.boolean().default(false),
});

export const QuizCreateSchema = QuizBasicSchema.extend({
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  questions: z
    .array(QuestionSchema)
    .min(1, "Quiz must contain at least 1 question"),
});

export type QuizBasicFormValues = z.infer<typeof QuizBasicSchema>;
export type QuestionFormValues = z.infer<typeof QuestionSchema>;
export type QuizCreateFormValues = z.infer<typeof QuizCreateSchema>;
