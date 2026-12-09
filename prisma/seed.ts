import { PrismaClient, Role, CalendarStatus, Curriculum, GradeLevel, EventCategory, ThreadStatus, DistributionStatus, RaporStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Syafana Academic Portal database...");

  // Clear existing data in dependency order
  await prisma.reportSubjectScore.deleteMany();
  await prisma.reportCard.deleteMany();
  await prisma.student.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.unitDistribution.deleteMany();
  await prisma.reviewReply.deleteMany();
  await prisma.reviewThread.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.academicYear.deleteMany();
  await prisma.user.deleteMany();

  const defaultPasswordHash = await bcrypt.hash("Syafana2026!", 10);

  // 1. Seed Users (All RBAC Roles)
  const adminUser = await prisma.user.create({
    data: {
      name: "Ust. Farhan Al-Hafidz, M.Pd",
      email: "admin@syafana.sch.id",
      passwordHash: defaultPasswordHash,
      role: Role.ADMIN_AKADEMIK,
      campus: "Secondary BSD",
      isDemo: true,
    },
  });

  const guruUser = await prisma.user.create({
    data: {
      name: "Ms. Nadia Kusuma, S.Pd",
      email: "guru@syafana.sch.id",
      passwordHash: defaultPasswordHash,
      role: Role.GURU,
      campus: "Secondary BSD",
      isDemo: true,
    },
  });

  await prisma.user.create({
    data: {
      name: "Mr. Hendra Wijaya, M.Sc",
      email: "walikelas@syafana.sch.id",
      passwordHash: defaultPasswordHash,
      role: Role.WALI_KELAS,
      campus: "Secondary BSD",
      isDemo: true,
    },
  });

  const headLevelUser = await prisma.user.create({
    data: {
      name: "Ust. Ridwan Kamil, Lc",
      email: "headlevel@syafana.sch.id",
      passwordHash: defaultPasswordHash,
      role: Role.HEAD_LEVEL,
      campus: "Secondary BSD",
      isDemo: true,
    },
  });

  const vpUser = await prisma.user.create({
    data: {
      name: "Dr. Ratna Sari Dewi, M.Ed",
      email: "vp@syafana.sch.id",
      passwordHash: defaultPasswordHash,
      role: Role.VP_AKADEMIK,
      campus: "Secondary BSD",
      isDemo: true,
    },
  });

  await prisma.user.create({
    data: {
      name: "H. Ahmad Fauzi, M.Pd",
      email: "principal@syafana.sch.id",
      passwordHash: defaultPasswordHash,
      role: Role.PRINCIPAL,
      campus: "Secondary BSD",
      isDemo: true,
    },
  });

  await prisma.user.create({
    data: {
      name: "Dr. H. Nanang Firdaus, M.A",
      email: "yayasan@syafana.sch.id",
      passwordHash: defaultPasswordHash,
      role: Role.YAYASAN,
      campus: "Yayasan Syafana",
      isDemo: true,
    },
  });

  const parentAhmad = await prisma.user.create({
    data: {
      name: "Bapak Ahmad Hidayat",
      email: "ortu.ahmad@syafana.sch.id",
      passwordHash: defaultPasswordHash,
      role: Role.ORANG_TUA,
      campus: "Secondary BSD",
      isDemo: true,
    },
  });

  const parentSiti = await prisma.user.create({
    data: {
      name: "Ibu Siti Rahmawati",
      email: "ortu.siti@syafana.sch.id",
      passwordHash: defaultPasswordHash,
      role: Role.ORANG_TUA,
      campus: "Secondary BSD",
      isDemo: true,
    },
  });

  // 2. Seed Academic Years
  const ay2026 = await prisma.academicYear.create({
    data: {
      code: "2026/2027",
      label: "Tahun Ajaran 2026/2027",
      version: "v1.0",
      status: CalendarStatus.DRAFT,
      isCurrent: true,
    },
  });

  const ay2025 = await prisma.academicYear.create({
    data: {
      code: "2025/2026",
      label: "Tahun Ajaran 2025/2026",
      version: "v2.4",
      status: CalendarStatus.APPROVED,
      isCurrent: false,
      lockedAt: new Date("2025-06-18T09:00:00Z"),
      approvedBy: "Dr. H. Nanang Firdaus, M.A (Ketua Yayasan)",
    },
  });

  // 3. Seed 14 Calendar Events for TA 2026/2027 (Including Oct 14, 2026 Grade 9 Conflict!)
  const eventsData = [
    {
      title: "Masa Pengenalan Lingkungan Sekolah (MPLS) & Orientasi SPARK",
      description: "Orientasi siswa baru kelas 7 dan pengenalan sistem pembelajaran terpadu SPARK.",
      startDate: new Date("2026-07-13T07:30:00Z"),
      endDate: new Date("2026-07-15T14:00:00Z"),
      curriculum: Curriculum.NASIONAL,
      grade: GradeLevel.GRADE_7,
      campus: "Secondary BSD",
      category: EventCategory.KEGIATAN_SISWA,
    },
    {
      title: "Cambridge Lower Secondary Diagnostic Assessment",
      description: "Pemetaan kompetensi awal English, Mathematics, dan Science untuk seluruh jenjang.",
      startDate: new Date("2026-07-22T08:00:00Z"),
      endDate: new Date("2026-07-24T12:00:00Z"),
      curriculum: Curriculum.CAMBRIDGE,
      grade: GradeLevel.SEMUA_JENJANG,
      campus: "Secondary BSD",
      category: EventCategory.UJIAN,
    },
    {
      title: "Pembukaan Program Tahfidz & Iftitah Al-Azhar",
      description: "Khataman pembuka tahun ajaran dan penempatan halaqah Al-Qur'an.",
      startDate: new Date("2026-08-03T07:30:00Z"),
      endDate: new Date("2026-08-03T11:30:00Z"),
      curriculum: Curriculum.AL_AZHAR,
      grade: GradeLevel.SEMUA_JENJANG,
      campus: "Secondary BSD",
      category: EventCategory.KEAGAMAAN,
    },
    {
      title: "Upacara HUT RI ke-81 & Syafana Leadership Fair",
      description: "Upacara bendera lintas kampus dan pameran proyek kepemimpinan siswa.",
      startDate: new Date("2026-08-17T07:00:00Z"),
      endDate: new Date("2026-08-17T13:00:00Z"),
      curriculum: Curriculum.NASIONAL,
      grade: GradeLevel.SEMUA_JENJANG,
      campus: "Semua Kampus",
      category: EventCategory.KEGIATAN_SISWA,
    },
    {
      title: "Asesmen Nasional Berbasis Komputer (ANBK) Utama",
      description: "Pelaksanaan ANBK Kemendikdasmen untuk sampel siswa Grade 8.",
      startDate: new Date("2026-09-09T07:30:00Z"),
      endDate: new Date("2026-09-10T13:30:00Z"),
      curriculum: Curriculum.NASIONAL,
      grade: GradeLevel.GRADE_8,
      campus: "Secondary BSD",
      category: EventCategory.UJIAN,
    },
    {
      title: "Penilaian Tengah Semester (PTS) Ganjil Terpadu",
      description: "Evaluasi tengah semester untuk mata pelajaran kurikulum Nasional.",
      startDate: new Date("2026-09-21T07:30:00Z"),
      endDate: new Date("2026-09-25T13:00:00Z"),
      curriculum: Curriculum.NASIONAL,
      grade: GradeLevel.SEMUA_JENJANG,
      campus: "Secondary BSD",
      category: EventCategory.UJIAN,
    },
    // CONFLICT PAIR ON 2026-10-14 FOR GRADE 9
    {
      title: "Cambridge Checkpoint Mock Exam",
      description: "Simulasi ujian Cambridge Lower Secondary Checkpoint (English, Math, Science) Grade 9.",
      startDate: new Date("2026-10-14T07:30:00Z"),
      endDate: new Date("2026-10-14T14:30:00Z"),
      curriculum: Curriculum.CAMBRIDGE,
      grade: GradeLevel.GRADE_9,
      campus: "Secondary BSD",
      category: EventCategory.UJIAN,
    },
    {
      title: "Simulasi Imtihan Syafahi Al-Azhar",
      description: "Ujian lisan Bahasa Arab, Fiqih, dan Tahfidz Al-Azhar untuk persiapan kelulusan Grade 9.",
      startDate: new Date("2026-10-14T08:00:00Z"),
      endDate: new Date("2026-10-14T13:00:00Z"),
      curriculum: Curriculum.AL_AZHAR,
      grade: GradeLevel.GRADE_9,
      campus: "Secondary BSD",
      category: EventCategory.UJIAN,
    },
    {
      title: "Syafana Science & Innovation Expo (SPARK Showcase)",
      description: "Pameran karya ilmiah siswa Secondary dan kolaborasi riset antar kampus.",
      startDate: new Date("2026-10-28T08:00:00Z"),
      endDate: new Date("2026-10-29T15:00:00Z"),
      curriculum: Curriculum.CAMBRIDGE,
      grade: GradeLevel.GRADE_7,
      campus: "Gading Serpong",
      category: EventCategory.AKADEMIK,
    },
    {
      title: "Mabit & Mukhayyam Al-Qur'an Grade 8",
      description: "Penguatan hafalan dan karakter Islami di kampus Utama.",
      startDate: new Date("2026-11-13T15:00:00Z"),
      endDate: new Date("2026-11-14T10:00:00Z"),
      curriculum: Curriculum.AL_AZHAR,
      grade: GradeLevel.GRADE_8,
      campus: "Graha Raya",
      category: EventCategory.KEAGAMAAN,
    },
    {
      title: "Penilaian Akhir Semester (PAS) Ganjil",
      description: "Ujian akhir semester ganjil lintas kurikulum Nasional, Cambridge, dan Al-Azhar.",
      startDate: new Date("2026-11-30T07:30:00Z"),
      endDate: new Date("2026-12-08T13:30:00Z"),
      curriculum: Curriculum.NASIONAL,
      grade: GradeLevel.SEMUA_JENJANG,
      campus: "Secondary BSD",
      category: EventCategory.UJIAN,
    },
    {
      title: "Pembagian Rapor Semester Ganjil (PPB Mobile & Tatap Muka)",
      description: "Penerbitan rapor hasil belajar Subbab 2.5 dan konsultasi orang tua.",
      startDate: new Date("2026-12-18T08:00:00Z"),
      endDate: new Date("2026-12-18T14:00:00Z"),
      curriculum: Curriculum.NASIONAL,
      grade: GradeLevel.SEMUA_JENJANG,
      campus: "Semua Kampus",
      category: EventCategory.RAPOR,
    },
    {
      title: "Libur Akhir Semester Ganjil",
      description: "Libur resmi akademik antar semester.",
      startDate: new Date("2026-12-21T00:00:00Z"),
      endDate: new Date("2027-01-03T23:59:00Z"),
      curriculum: Curriculum.NASIONAL,
      grade: GradeLevel.SEMUA_JENJANG,
      campus: "Semua Kampus",
      category: EventCategory.LIBUR,
    },
    {
      title: "Cambridge Lower Secondary Checkpoint Official Exam",
      description: "Ujian resmi internasional Cambridge Assessment untuk siswa Grade 9.",
      startDate: new Date("2027-04-19T07:30:00Z"),
      endDate: new Date("2027-04-22T14:00:00Z"),
      curriculum: Curriculum.CAMBRIDGE,
      grade: GradeLevel.GRADE_9,
      campus: "Secondary BSD",
      category: EventCategory.UJIAN,
    },
  ];

  const createdEvents = [];
  for (const ev of eventsData) {
    const created = await prisma.calendarEvent.create({
      data: {
        ...ev,
        academicYearId: ay2026.id,
        createdById: adminUser.id,
        isPublished: true,
      },
    });
    createdEvents.push(created);
  }

  // Seed 4 Official APPROVED Events for TA 2025/2026 (visible on /publik/kalender immediately)
  const archiveEvents = [
    {
      title: "Asesmen Sumatif Akhir Tahun (ASAT) TA 2025/2026",
      description: "Ujian kenaikan kelas terpadu untuk seluruh siswa Grade 7 & 8.",
      startDate: new Date("2026-06-02T07:30:00Z"),
      endDate: new Date("2026-06-10T13:00:00Z"),
      curriculum: Curriculum.NASIONAL,
      grade: GradeLevel.SEMUA_JENJANG,
      campus: "Secondary BSD",
      category: EventCategory.UJIAN,
    },
    {
      title: "Cambridge Checkpoint Result Release 2026",
      description: "Distribusi sertifikat hasil ujian Cambridge Lower Secondary Grade 9.",
      startDate: new Date("2026-06-15T08:00:00Z"),
      endDate: new Date("2026-06-15T12:00:00Z"),
      curriculum: Curriculum.CAMBRIDGE,
      grade: GradeLevel.GRADE_9,
      campus: "Secondary BSD",
      category: EventCategory.AKADEMIK,
    },
    {
      title: "Wisuda Tahfidz & Haflah Akhirussanah Al-Azhar",
      description: "Apresiasi capaian hafalan Al-Qur'an dan kelulusan program Al-Azhar.",
      startDate: new Date("2026-06-17T08:00:00Z"),
      endDate: new Date("2026-06-17T13:00:00Z"),
      curriculum: Curriculum.AL_AZHAR,
      grade: GradeLevel.GRADE_9,
      campus: "Secondary BSD",
      category: EventCategory.KEAGAMAAN,
    },
    {
      title: "Pembagian Rapor Kenaikan Kelas TA 2025/2026",
      description: "Penerbitan rapor akhir tahun ajaran 2025/2026.",
      startDate: new Date("2026-06-19T08:00:00Z"),
      endDate: new Date("2026-06-19T14:00:00Z"),
      curriculum: Curriculum.NASIONAL,
      grade: GradeLevel.SEMUA_JENJANG,
      campus: "Semua Kampus",
      category: EventCategory.RAPOR,
    },
  ];

  for (const ev of archiveEvents) {
    await prisma.calendarEvent.create({
      data: {
        ...ev,
        academicYearId: ay2025.id,
        createdById: adminUser.id,
        isPublished: true,
      },
    });
  }

  // 4. Seed Review Threads
  const cambridgeConflictEvent = createdEvents.find((e) => e.title.includes("Cambridge Checkpoint Mock"));
  const thread1 = await prisma.reviewThread.create({
    data: {
      academicYearId: ay2026.id,
      eventId: cambridgeConflictEvent?.id,
      title: "Bentrok Jadwal 14 Okt 2026: Mock Exam Cambridge vs Imtihan Syafahi Grade 9",
      authorId: headLevelUser.id,
      authorRole: Role.HEAD_LEVEL,
      status: ThreadStatus.NEEDS_FOLLOWUP,
    },
  });

  await prisma.reviewReply.createMany({
    data: [
      {
        threadId: thread1.id,
        authorId: headLevelUser.id,
        authorRole: Role.HEAD_LEVEL,
        body: "Siswa Grade 9 tidak memungkinkan mengikuti dua ujian besar di hari yang sama (14 Oktober 2026). Mohon pergeseran salah satu jadwal ke tanggal kerja kosong terdekat.",
      },
      {
        threadId: thread1.id,
        authorId: guruUser.id,
        authorRole: Role.GURU,
        body: "Tim Al-Azhar siap menggeser Simulasi Imtihan Syafahi ke tanggal 15 atau 16 Oktober 2026 agar siswa memiliki jeda istirahat.",
      },
    ],
  });

  const thread2 = await prisma.reviewThread.create({
    data: {
      academicYearId: ay2026.id,
      title: "Validasi Durasi Libur Semester Ganjil & Sinkronisasi 7 Kampus",
      authorId: vpUser.id,
      authorRole: Role.VP_AKADEMIK,
      status: ThreadStatus.RESOLVED,
    },
  });

  await prisma.reviewReply.create({
    data: {
      threadId: thread2.id,
      authorId: adminUser.id,
      authorRole: Role.ADMIN_AKADEMIK,
      body: "Tanggal libur telah disinkronkan mulai 21 Desember 2026 hingga 3 Januari 2027 untuk seluruh 7 kampus Syafana.",
    },
  });

  // 5. Seed 6 Unit Distributions
  await prisma.unitDistribution.createMany({
    data: [
      {
        academicYearId: ay2026.id,
        unitName: "Kurikulum Nasional (Secondary BSD)",
        picName: "Dr. Ratna Sari Dewi, M.Ed",
        status: DistributionStatus.DIKONFIRMASI,
        confirmedAt: new Date("2026-06-05T10:15:00Z"),
        notes: "Silabus & minggu efektif sudah selaras.",
      },
      {
        academicYearId: ay2026.id,
        unitName: "Kurikulum Cambridge Assessment",
        picName: "Mr. Hendra Wijaya, M.Sc",
        status: DistributionStatus.TERKIRIM,
        notes: "Menunggu resolusi bentrok Mock Exam 14 Okt.",
      },
      {
        academicYearId: ay2026.id,
        unitName: "Kurikulum Al-Azhar & Tahfidz",
        picName: "Ust. Ridwan Kamil, Lc",
        status: DistributionStatus.TERKIRIM,
        notes: "Menunggu penyesuaian tanggal Imtihan Syafahi.",
      },
      {
        academicYearId: ay2026.id,
        unitName: "Kesiswaan & Ekstrakurikuler",
        picName: "Ust. Farhan Al-Hafidz, M.Pd",
        status: DistributionStatus.DIKONFIRMASI,
        confirmedAt: new Date("2026-06-06T08:30:00Z"),
        notes: "Jadwal MPLS & Expo tervalidasi.",
      },
      {
        academicYearId: ay2026.id,
        unitName: "Sarana, Prasarana & Operasional 7 Kampus",
        picName: "Bpk. Dedi Kurniawan",
        status: DistributionStatus.MENUNGGU,
        notes: "Menunggu pengesahan final Yayasan untuk booking aula.",
      },
      {
        academicYearId: ay2026.id,
        unitName: "Humas, SPARK & Portal Orang Tua",
        picName: "Ibu Maya Putri",
        status: DistributionStatus.MENUNGGU,
        notes: "Siap dipublikasikan ke portal publik setelah APPROVED.",
      },
    ],
  });

  // 6. Seed Immutable Audit Logs
  await prisma.auditLog.createMany({
    data: [
      {
        academicYearId: ay2026.id,
        actorId: adminUser.id,
        actorName: adminUser.name,
        actorRole: "ADMIN_AKADEMIK",
        action: "CALENDAR_INITIALIZED",
        entityType: "ACADEMIC_YEAR",
        entityId: ay2026.id,
        summary: "Inisialisasi draf Kalender Akademik Terpadu TA 2026/2027 (v1.0) lintas 3 kurikulum.",
        beforeSnapshot: { status: null, version: null, eventCount: 0 },
        afterSnapshot: { status: "DRAFT", version: "v1.0", eventCount: 14 },
      },
      {
        academicYearId: ay2026.id,
        actorId: headLevelUser.id,
        actorName: headLevelUser.name,
        actorRole: "HEAD_LEVEL",
        action: "REVIEW_THREAD_OPENED",
        entityType: "REVIEW_THREAD",
        entityId: thread1.id,
        summary: "Melaporkan bentrok jadwal Grade 9 pada 14 Oktober 2026 (Cambridge vs Al-Azhar).",
        beforeSnapshot: { conflictStatus: "UNREVIEWED" },
        afterSnapshot: { conflictStatus: "NEEDS_FOLLOWUP", date: "2026-10-14" },
      },
    ],
  });

  // 7. Seed Students & Report Cards (Modul B - Subbab 2.5)
  const student1 = await prisma.student.create({
    data: {
      nis: "2609001",
      name: "Zaidan Al-Ghifari Hidayat",
      grade: GradeLevel.GRADE_9,
      className: "9A - Cambridge Bilingual",
      campus: "Secondary BSD",
      parentId: parentAhmad.id,
      waliKelasName: "Mr. Hendra Wijaya, M.Sc",
    },
  });

  const student2 = await prisma.student.create({
    data: {
      nis: "2607014",
      name: "Aisyah Humaira Hidayat",
      grade: GradeLevel.GRADE_7,
      className: "7B - Reguler Tahfidz",
      campus: "Secondary BSD",
      parentId: parentAhmad.id,
      waliKelasName: "Ms. Nadia Kusuma, S.Pd",
    },
  });

  const student3 = await prisma.student.create({
    data: {
      nis: "2608022",
      name: "Rayyan Pratama",
      grade: GradeLevel.GRADE_8,
      className: "8A - Cambridge Bilingual",
      campus: "Secondary BSD",
      parentId: parentSiti.id,
      waliKelasName: "Mr. Hendra Wijaya, M.Sc",
    },
  });

  // Report Card 1: DITERBITKAN_ORTU (Ready for Parent mobile preview)
  const rc1 = await prisma.reportCard.create({
    data: {
      studentId: student1.id,
      academicYearId: ay2026.id,
      semester: "Ganjil",
      status: RaporStatus.DITERBITKAN_ORTU,
      waliKelasNote: "Zaidan menunjukkan kemajuan pesat dalam riset sains Cambridge dan kedisiplinan shalat berjamaah.",
      vpNote: "Nilai tervalidasi sesuai standar KKM lintas 3 kurikulum.",
      principalNote: "Pertahankan prestasi akademik dan hafalan Juz 29.",
      attendancePresent: 88,
      attendanceSick: 1,
      attendancePermit: 1,
      publishedAt: new Date("2026-12-08T08:00:00Z"),
    },
  });

  await prisma.reportSubjectScore.createMany({
    data: [
      {
        reportCardId: rc1.id,
        subjectName: "Matematika",
        curriculum: Curriculum.NASIONAL,
        score: 92,
        predicate: "A",
        competencyNote: "Sangat baik dalam pemodelan aljabar linear dan geometri analitik.",
        teacherName: "Ms. Nadia Kusuma, S.Pd",
      },
      {
        reportCardId: rc1.id,
        subjectName: "Cambridge Lower Secondary Science",
        curriculum: Curriculum.CAMBRIDGE,
        score: 89,
        predicate: "A",
        competencyNote: "Mampu merancang eksperimen laboratorium secara mandiri dengan analisis data presisi.",
        teacherName: "Mr. Hendra Wijaya, M.Sc",
      },
      {
        reportCardId: rc1.id,
        subjectName: "Cambridge Global English",
        curriculum: Curriculum.CAMBRIDGE,
        score: 91,
        predicate: "A",
        competencyNote: "Kemampuan menulis esai argumentatif dan presentasi lisan sangat terstruktur.",
        teacherName: "Mr. Hendra Wijaya, M.Sc",
      },
      {
        reportCardId: rc1.id,
        subjectName: "Tahfidz & Bahasa Arab Al-Azhar",
        curriculum: Curriculum.AL_AZHAR,
        score: 94,
        predicate: "A",
        competencyNote: "Mutqin Juz 30 & 29 dengan makharijul huruf yang fasih.",
        teacherName: "Ust. Ridwan Kamil, Lc",
      },
    ],
  });

  // Report Card 2: INPUT_GURU (Teacher stage - ready to test strict state machine)
  const rc2 = await prisma.reportCard.create({
    data: {
      studentId: student2.id,
      academicYearId: ay2026.id,
      semester: "Ganjil",
      status: RaporStatus.INPUT_GURU,
      waliKelasNote: "Menunggu kelengkapan deskripsi capaian kompetensi.",
      attendancePresent: 89,
      attendanceSick: 1,
      attendancePermit: 0,
    },
  });

  await prisma.reportSubjectScore.createMany({
    data: [
      {
        reportCardId: rc2.id,
        subjectName: "Bahasa Indonesia",
        curriculum: Curriculum.NASIONAL,
        score: 87,
        predicate: "B",
        competencyNote: "Baik dalam menyusun teks deskripsi dan literasi kritis.",
        teacherName: "Ms. Nadia Kusuma, S.Pd",
      },
      {
        reportCardId: rc2.id,
        subjectName: "Cambridge Mathematics Stage 7",
        curriculum: Curriculum.CAMBRIDGE,
        score: 85,
        predicate: "B",
        competencyNote: "Memahami konsep rasio dan proporsi dengan baik.",
        teacherName: "Mr. Hendra Wijaya, M.Sc",
      },
      {
        reportCardId: rc2.id,
        subjectName: "Fiqih Ibadah Al-Azhar",
        curriculum: Curriculum.AL_AZHAR,
        score: 90,
        predicate: "A",
        competencyNote: "Sangat baik dalam praktik ibadah harian.",
        teacherName: "Ust. Ridwan Kamil, Lc",
      },
    ],
  });

  // Report Card 3: REVIEW_VP (Owned by parentSiti - tests Anti-IDOR isolation)
  const rc3 = await prisma.reportCard.create({
    data: {
      studentId: student3.id,
      academicYearId: ay2026.id,
      semester: "Ganjil",
      status: RaporStatus.REVIEW_VP,
      waliKelasNote: "Seluruh nilai telah diverifikasi wali kelas 8A.",
      attendancePresent: 86,
      attendanceSick: 2,
      attendancePermit: 2,
    },
  });

  await prisma.reportSubjectScore.createMany({
    data: [
      {
        reportCardId: rc3.id,
        subjectName: "Matematika",
        curriculum: Curriculum.NASIONAL,
        score: 88,
        predicate: "A",
        competencyNote: "Konsisten menyelesaikan soal pemecahan masalah.",
        teacherName: "Ms. Nadia Kusuma, S.Pd",
      },
      {
        reportCardId: rc3.id,
        subjectName: "Al-Qur'an & Tajwid Al-Azhar",
        curriculum: Curriculum.AL_AZHAR,
        score: 91,
        predicate: "A",
        competencyNote: "Bacaan tartil dan penguasaan hukum nun mati sangat baik.",
        teacherName: "Ust. Ridwan Kamil, Lc",
      },
    ],
  });

  console.log("Seeding completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
