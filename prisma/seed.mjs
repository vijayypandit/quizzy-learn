import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Quizzy database...");

  // 1. Ensure Creator user exists
  const creator = await prisma.user.upsert({
    where: { email: "admin@quizzylearn.com" },
    update: {},
    create: {
      id: "creator-admin-001",
      name: "Quizzy Administrator",
      email: "admin@quizzylearn.com",
      role: "SUPER_ADMIN",
      language: "en",
    },
  });

  // 2. Seed Organization: Vijay Classes
  const org = await prisma.organization.upsert({
    where: { slug: "vijay-classes" },
    update: {},
    create: {
      id: "org-vijay-classes-001",
      name: "Vijay Classes",
      slug: "vijay-classes",
      description: "Premier institute for competitive exam preparation and state services coaching.",
      status: "APPROVED",
      createdById: creator.id,
    },
  });

  console.log("Seeded Organization:", org.name);

  // 3. Seed 13 Quizzes
  const quizzes = [
    {
      id: "quiz-world-map-001",
      titleEn: "World Map (Global Geography)",
      titleHi: "विश्व मानचित्र (World Map)",
      descriptionEn: "Comprehensive test covering continents, oceans, major mountain ranges, straits, and geopolitical boundaries across the globe.",
      descriptionHi: "महाद्वीपों, महासागरों, प्रमुख पर्वत श्रृंखलाओं, जलडमरूमध्य और वैश्विक सीमाओं को कवर करने वाला व्यापक परीक्षण।",
      subject: "World Map",
      language: "BOTH",
      durationMinutes: 30,
      passingPercent: 60,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: true,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-static-gk-002",
      titleEn: "Static General Knowledge Comprehensive",
      titleHi: "सामान्य ज्ञान (Static General Knowledge)",
      descriptionEn: "Test your mastery of national parks, biosphere reserves, classical dances, awards, and historical monuments in India.",
      descriptionHi: "भारत के राष्ट्रीय उद्यानों, जैवमंडल भंडारों, शास्त्रीय नृत्यों, पुरस्कारों और ऐतिहासिक स्मारकों पर अपनी पकड़ का परीक्षण करें।",
      subject: "GK",
      language: "BOTH",
      durationMinutes: 60,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: true,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-current-affairs-003",
      titleEn: "Current Affairs - Competition Championship",
      titleHi: "करेंट अफेयर्स (Current Affairs - Competition)",
      descriptionEn: "Important national and international events, multilateral summits, awards, appointments, and government schemes from recent months.",
      descriptionHi: "हाल के महीनों के महत्वपूर्ण राष्ट्रीय और अंतर्राष्ट्रीय घटनाक्रम, बहुपक्षीय शिखर सम्मेलन, पुरस्कार और सरकारी योजनाएं।",
      subject: "Current Affairs",
      language: "BOTH",
      durationMinutes: 30,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: true,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-biology-004",
      titleEn: "Biology - Cell Biology and Human Physiology",
      titleHi: "जीव विज्ञान (Biology Basics)",
      descriptionEn: "Fundamental concepts of cell structure, enzyme kinetics, circulatory system, and metabolic pathways designed for Hindi medium aspirants.",
      descriptionHi: "कोशिका संरचना, एंजाइम, परिसंचरण तंत्र और चयापचय पथ के मूलभूत सिद्धांत।",
      subject: "Biology",
      language: "HI",
      durationMinutes: 10,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-chemistry-005",
      titleEn: "Chemistry Fundamentals & Periodic Table",
      titleHi: "रसायन विज्ञान (Chemistry Fundamentals)",
      descriptionEn: "Essential concepts in physical and inorganic chemistry, periodic trends, bonding, and everyday chemical reactions.",
      descriptionHi: "भौतिक और अकार्बनिक रसायन विज्ञान, आवर्त सारणी के रुझान और दैनिक जीवन में रासायनिक अभिक्रियाएं।",
      subject: "Chemistry",
      language: "HI",
      durationMinutes: 10,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-geography-006",
      titleEn: "Physical Geography of India",
      titleHi: "भारत का भौतिक भूगोल (Physical Geography)",
      descriptionEn: "Detailed review of river drainage systems, Himalayas geomorphology, climate zones, and monsoon patterns in India.",
      descriptionHi: "भारत की नदी प्रणालियों, हिमालय के भू-आकृति विज्ञान, जलवायु क्षेत्रों और मानसून का विस्तृत अवलोकन।",
      subject: "Geography",
      language: "EN",
      durationMinutes: 10,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-gk-007",
      titleEn: "General Knowledge Quiz - Core Essentials",
      titleHi: "सामान्य ज्ञान प्रश्नोत्तरी - मूल तत्व",
      descriptionEn: "Standard rapid-fire general knowledge questions on international organizations, world capitals, and historical discoveries.",
      descriptionHi: "अंतर्राष्ट्रीय संगठनों, विश्व की राजधानियों और ऐतिहासिक खोजों पर त्वरित सामान्य ज्ञान प्रश्न।",
      subject: "GK",
      language: "EN",
      durationMinutes: 30,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-history-008",
      titleEn: "Prehistoric History & Indus Valley Civilization",
      titleHi: "प्रागैतिहासिक इतिहास (Prehistoric History)",
      descriptionEn: "Stone Age periods, Neolithic settlements, Harappan town planning, trade relations, and archaeological discoveries.",
      descriptionHi: "पाषाण काल, नवपाषाण बस्तियां, हड़प्पा नगर नियोजन, व्यापारिक संबंध और पुरातात्विक साक्ष्य।",
      subject: "History",
      language: "EN",
      durationMinutes: 20,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-history-009",
      titleEn: "Indian Modern History - National Movement",
      titleHi: "आधुनिक भारत का इतिहास - स्वतंत्रता संग्राम",
      descriptionEn: "From the 1857 uprising to independence: socio-religious reform movements, Indian National Congress sessions, and Gandhian phases.",
      descriptionHi: "1857 के संग्राम से स्वतंत्रता तक: सामाजिक-धार्मिक सुधार आंदोलन, कांग्रेस अधिवेशन और गांधीवादी चरण।",
      subject: "History",
      language: "EN",
      durationMinutes: 10,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-history-010",
      titleEn: "Ancient Indian History - Vedic & Mauryan Eras",
      titleHi: "प्राचीन भारत का इतिहास - वैदिक एवं मौर्य काल",
      descriptionEn: "In-depth questions on Rigvedic society, Later Vedic polity, Mahajanapadas, Buddhism, Jainism, and the Mauryan administration.",
      descriptionHi: "ऋग्वैदिक समाज, उत्तर वैदिक राजनीति, महाजनपद, बौद्ध, जैन धर्म और मौर्य प्रशासन पर महत्वपूर्ण प्रश्न।",
      subject: "History",
      language: "EN",
      durationMinutes: 5,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-polity-011",
      titleEn: "Indian Polity & Constitution - Fundamentals",
      titleHi: "भारतीय राजव्यवस्था एवं संविधान (Indian Polity)",
      descriptionEn: "Preamble, Fundamental Rights, Directive Principles of State Policy, and Fundamental Duties with landmark Supreme Court cases.",
      descriptionHi: "प्रस्तावना, मौलिक अधिकार, राज्य के नीति निर्देशक तत्व और मौलिक कर्तव्य तथा महत्वपूर्ण न्यायिक निर्णय।",
      subject: "Polity",
      language: "BOTH",
      durationMinutes: 20,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: false,
      status: "PUBLISHED",
      creatorId: creator.id,
    },
    {
      id: "quiz-polity-012",
      titleEn: "Indian Polity Part 1 - Governance & Union Executive",
      titleHi: "भारतीय राजव्यवस्था भाग 1 (Vijay Classes Partner)",
      descriptionEn: "Curated partner quiz by Vijay Classes focusing on President, Prime Minister, Union Council of Ministers, and Parliamentary procedures.",
      descriptionHi: "विजय क्लासेस द्वारा तैयार विशेष प्रश्नोत्तरी: राष्ट्रपति, प्रधानमंत्री, केंद्रीय मंत्रिपरिषद और संसदीय प्रक्रियाएं।",
      subject: "Polity",
      language: "BOTH",
      durationMinutes: 60,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: true,
      status: "PUBLISHED",
      creatorId: creator.id,
      orgId: org.id,
    },
    {
      id: "quiz-polity-013",
      titleEn: "Indian Polity Part 2 - Judiciary & Constitutional Bodies",
      titleHi: "भारतीय राजव्यवस्था भाग 2 (Vijay Classes Partner)",
      descriptionEn: "Curated partner quiz by Vijay Classes on Supreme Court jurisdiction, High Courts, Election Commission, CAG, and UPSC.",
      descriptionHi: "सर्वोच्च न्यायालय, उच्च न्यायालय, चुनाव आयोग, कैग और यूपीएससी पर विजय क्लासेस का विशेष मॉक टेस्ट।",
      subject: "Polity",
      language: "BOTH",
      durationMinutes: 30,
      passingPercent: 50,
      startAt: new Date("2026-11-17T14:30:00.000Z"),
      endAt: new Date("2026-11-30T06:30:00.000Z"),
      isChallenge: false,
      isPartner: true,
      status: "PUBLISHED",
      creatorId: creator.id,
      orgId: org.id,
    },
  ];

  for (const q of quizzes) {
    await prisma.quiz.upsert({
      where: { id: q.id },
      update: {},
      create: q,
    });
  }
  console.log(`Seeded ${quizzes.length} Quizzes successfully.`);

  // 4. Seed Feedback
  const feedbacks = [
    {
      id: "fb-001",
      userId: creator.id,
      quizId: "quiz-world-map-001",
      rating: 5,
      comment: "Great platform for learning and testing knowledge.",
      createdAt: new Date("2026-11-15T01:16:00.000+05:30"),
    },
    {
      id: "fb-002",
      userId: creator.id,
      quizId: "quiz-polity-012",
      rating: 5,
      comment: "The timed challenges push you to think fast and accurately. Loved the Vijay Classes partner quizzes!",
      createdAt: new Date("2026-11-18T10:30:00.000+05:30"),
    },
    {
      id: "fb-003",
      userId: creator.id,
      quizId: "quiz-static-gk-002",
      rating: 5,
      comment: "Clean UI, seamless navigation, and top quality mock tests for civil services and state exams.",
      createdAt: new Date("2026-11-20T16:45:00.000+05:30"),
    },
  ];

  for (const fb of feedbacks) {
    await prisma.feedback.upsert({
      where: { id: fb.id },
      update: {},
      create: fb,
    });
  }
  console.log(`Seeded ${feedbacks.length} Feedbacks successfully.`);
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
