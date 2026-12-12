import ExcelJS from "exceljs";
import { QuestionSchema, type QuestionFormValues } from "@/lib/validations/quiz";

export const MAX_IMPORT_QUESTIONS = 30;
export const MAX_SPREADSHEET_BYTES = 2 * 1024 * 1024; // 2 MB

export interface SpreadsheetImportResult {
  questions: QuestionFormValues[];
  errors: string[];
  totalRowsRead: number;
}

type CanonicalField =
  | "questionEn"
  | "questionHi"
  | "optionA"
  | "optionB"
  | "optionC"
  | "optionD"
  | "optionAHi"
  | "optionBHi"
  | "optionCHi"
  | "optionDHi"
  | "correctAnswer"
  | "correctIndex"
  | "marks"
  | "explanation";

const HEADER_ALIASES: Record<string, CanonicalField> = {
  question: "questionEn",
  questionen: "questionEn",
  questionenglish: "questionEn",
  texten: "questionEn",
  questiontext: "questionEn",
  q: "questionEn",
  questionhi: "questionHi",
  questionhindi: "questionHi",
  questionne: "questionHi",
  questionnepali: "questionHi",
  texthi: "questionHi",
  textne: "questionHi",
  optiona: "optionA",
  optionaen: "optionA",
  option1: "optionA",
  option1en: "optionA",
  opta: "optionA",
  opt1: "optionA",
  a: "optionA",
  optionb: "optionB",
  optionben: "optionB",
  option2: "optionB",
  option2en: "optionB",
  optb: "optionB",
  opt2: "optionB",
  b: "optionB",
  optionc: "optionC",
  optioncen: "optionC",
  option3: "optionC",
  option3en: "optionC",
  optc: "optionC",
  opt3: "optionC",
  c: "optionC",
  optiond: "optionD",
  optionden: "optionD",
  option4: "optionD",
  option4en: "optionD",
  optd: "optionD",
  opt4: "optionD",
  d: "optionD",
  optionahi: "optionAHi",
  option1hi: "optionAHi",
  optionane: "optionAHi",
  optionanepali: "optionAHi",
  optionbhi: "optionBHi",
  option2hi: "optionBHi",
  optionbne: "optionBHi",
  optionbnepali: "optionBHi",
  optionchi: "optionCHi",
  option3hi: "optionCHi",
  optioncne: "optionCHi",
  optioncnepali: "optionCHi",
  optiondhi: "optionDHi",
  option4hi: "optionDHi",
  optiondne: "optionDHi",
  optiondnepali: "optionDHi",
  correctanswer: "correctAnswer",
  correct: "correctAnswer",
  answer: "correctAnswer",
  ans: "correctAnswer",
  correctoption: "correctAnswer",
  correctindex: "correctIndex",
  marks: "marks",
  mark: "marks",
  score: "marks",
  points: "marks",
  explanation: "explanation",
  reason: "explanation",
  solution: "explanation",
  note: "explanation",
};

function normalizeHeader(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function cellToString(value: ExcelJS.CellValue | undefined): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("").trim();
    }
    if ("text" in value && typeof value.text === "string") {
      return value.text.trim();
    }
    if ("result" in value && value.result !== undefined) {
      return String(value.result).trim();
    }
  }
  return String(value).trim();
}

function parseCsvMatrix(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r") {
      if (cleaned[i + 1] === "\n") i++;
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell !== "")) rows.push(row);
  return rows;
}

function resolveCorrectIndex(
  rawValue: string,
  options: string[],
  isZeroBasedHeader: boolean
): number | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const upper = trimmed.toUpperCase();
  const letterMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
  if (upper in letterMap) return letterMap[upper];

  const optionPrefixMatch = upper.match(/^OPTION\s*([A-D1-4])$/);
  if (optionPrefixMatch) {
    const token = optionPrefixMatch[1];
    if (token in letterMap) return letterMap[token];
    const num = Number(token);
    if (num >= 1 && num <= 4) return num - 1;
  }

  if (/^[0-4]$/.test(trimmed)) {
    const num = Number(trimmed);
    if (isZeroBasedHeader) {
      return num >= 0 && num <= 3 ? num : null;
    }
    return num >= 1 && num <= 4 ? num - 1 : null;
  }

  const lower = trimmed.toLowerCase();
  const matchedIdx = options.findIndex((opt) => opt.trim().toLowerCase() === lower);
  return matchedIdx >= 0 ? matchedIdx : null;
}

function parseRowsMatrix(matrix: string[][]): SpreadsheetImportResult {
  if (matrix.length < 2) {
    return {
      questions: [],
      errors: ["Spreadsheet must include a header row and at least one question row."],
      totalRowsRead: 0,
    };
  }

  const headerRow = matrix[0];
  const columnMap = new Map<number, CanonicalField>();
  headerRow.forEach((header, idx) => {
    const canonical = HEADER_ALIASES[normalizeHeader(header)];
    if (canonical) columnMap.set(idx, canonical);
  });

  const mappedFields = new Set(columnMap.values());
  const requiredFields: CanonicalField[] = ["questionEn", "optionA", "optionB", "optionC", "optionD"];
  const missingRequired = requiredFields.filter((f) => !mappedFields.has(f));
  if (missingRequired.length > 0) {
    return {
      questions: [],
      errors: [
        `Missing required column(s): ${missingRequired.join(", ")}. Download the template for the exact column format.`,
      ],
      totalRowsRead: 0,
    };
  }
  if (!mappedFields.has("correctAnswer") && !mappedFields.has("correctIndex")) {
    return {
      questions: [],
      errors: [
        'Missing required "Correct Answer" column (accepted values: A/B/C/D, 1-4, or exact option text).',
      ],
      totalRowsRead: 0,
    };
  }

  const questions: QuestionFormValues[] = [];
  const errors: string[] = [];
  const dataRows = matrix.slice(1);

  for (let i = 0; i < dataRows.length; i++) {
    const rowNumber = i + 2; // 1-indexed spreadsheet row
    const cells = dataRows[i];
    if (!cells || cells.every((c) => !c.trim())) continue;

    const record: Partial<Record<CanonicalField, string>> = {};
    columnMap.forEach((field, colIdx) => {
      record[field] = (cells[colIdx] || "").trim();
    });

    const textEn = record.questionEn || "";
    const optionTexts = [
      record.optionA || "",
      record.optionB || "",
      record.optionC || "",
      record.optionD || "",
    ];

    if (!textEn) {
      errors.push(`Row ${rowNumber}: Question text is empty.`);
      continue;
    }
    const emptyOptIdx = optionTexts.findIndex((o) => !o);
    if (emptyOptIdx !== -1) {
      errors.push(
        `Row ${rowNumber}: Option ${String.fromCharCode(65 + emptyOptIdx)} is empty.`
      );
      continue;
    }

    const usesZeroBased = Boolean(record.correctIndex && !record.correctAnswer);
    const rawCorrect = record.correctAnswer || record.correctIndex || "";
    const correctIndex = resolveCorrectIndex(rawCorrect, optionTexts, usesZeroBased);
    if (correctIndex === null) {
      errors.push(
        `Row ${rowNumber}: Invalid Correct Answer "${rawCorrect}" (use A/B/C/D, 1-4, or exact option text).`
      );
      continue;
    }

    const rawMarks = record.marks || "1";
    const parsedMarks = Number(rawMarks);
    if (!Number.isFinite(parsedMarks) || parsedMarks < 1) {
      errors.push(`Row ${rowNumber}: Marks must be a number >= 1 (got "${rawMarks}").`);
      continue;
    }

    const candidate: QuestionFormValues = {
      textEn,
      textHi: record.questionHi || "",
      options: [
        { textEn: optionTexts[0], textHi: record.optionAHi || "" },
        { textEn: optionTexts[1], textHi: record.optionBHi || "" },
        { textEn: optionTexts[2], textHi: record.optionCHi || "" },
        { textEn: optionTexts[3], textHi: record.optionDHi || "" },
      ],
      correctIndex,
      marks: Math.round(parsedMarks),
      explanation: record.explanation || "",
    };

    const validated = QuestionSchema.safeParse(candidate);
    if (!validated.success) {
      errors.push(`Row ${rowNumber}: ${validated.error.issues[0]?.message || "Invalid question row."}`);
      continue;
    }

    questions.push(validated.data);
    if (questions.length > MAX_IMPORT_QUESTIONS) {
      return {
        questions: [],
        errors: [
          `Spreadsheet contains more than ${MAX_IMPORT_QUESTIONS} questions. A quiz can have at most ${MAX_IMPORT_QUESTIONS} questions.`,
        ],
        totalRowsRead: dataRows.length,
      };
    }
  }

  if (questions.length === 0 && errors.length === 0) {
    errors.push("No question rows found in the uploaded file.");
  }

  return {
    questions,
    errors,
    totalRowsRead: dataRows.length,
  };
}

export async function parseQuestionsSpreadsheet(
  buffer: Buffer,
  filename: string
): Promise<SpreadsheetImportResult> {
  const lowerName = filename.trim().toLowerCase();

  if (lowerName.endsWith(".csv")) {
    const matrix = parseCsvMatrix(buffer.toString("utf8"));
    return parseRowsMatrix(matrix);
  }

  if (lowerName.endsWith(".xlsx")) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) {
      return {
        questions: [],
        errors: ["The Excel workbook does not contain any worksheets."],
        totalRowsRead: 0,
      };
    }

    const matrix: string[][] = [];
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const rowValues: string[] = [];
      const colCount = Math.max(row.cellCount, row.actualCellCount);
      for (let c = 1; c <= colCount; c++) {
        rowValues.push(cellToString(row.getCell(c).value));
      }
      if (rowValues.some((v) => v !== "")) {
        matrix.push(rowValues);
      }
    });

    return parseRowsMatrix(matrix);
  }

  return {
    questions: [],
    errors: ["Unsupported file format. Please upload an .xlsx or .csv file."],
    totalRowsRead: 0,
  };
}

export async function buildQuestionsTemplateWorkbook(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Questions");

  sheet.columns = [
    { header: "Question", key: "question", width: 46 },
    { header: "Option A", key: "optionA", width: 22 },
    { header: "Option B", key: "optionB", width: 22 },
    { header: "Option C", key: "optionC", width: 22 },
    { header: "Option D", key: "optionD", width: 22 },
    { header: "Correct Answer", key: "correctAnswer", width: 16 },
    { header: "Marks", key: "marks", width: 10 },
    { header: "Explanation", key: "explanation", width: 42 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F2A5C" },
  };

  sheet.addRow({
    question: "Which is the longest river in Nepal?",
    optionA: "Koshi",
    optionB: "Gandaki",
    optionC: "Karnali",
    optionD: "Bagmati",
    correctAnswer: "C",
    marks: 1,
    explanation: "The Karnali River is the longest river in Nepal at about 507 km.",
  });

  sheet.addRow({
    question: "In which year was Lumbini enlisted as a UNESCO World Heritage Site?",
    optionA: "1979",
    optionB: "1997",
    optionC: "1984",
    optionD: "2001",
    correctAnswer: "B",
    marks: 1,
    explanation: "Lumbini, the birthplace of Lord Buddha, was designated a UNESCO World Heritage Site in 1997.",
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
