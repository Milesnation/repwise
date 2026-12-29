import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import { Pool } from "pg";
import * as schema from "./schema";

interface SeedTrainer {
  id: string;
  display_name: string;
  email: string;
  avatar_url: string;
  headline: string;
  specialty: string;
  bio: string;
  session_rate_cents: number;
  location: string;
  credentials: string[];
  response_time: string;
}

interface SeedLesson {
  title: string;
  description: string;
  video_url: string;
  poster_url: string;
  duration_seconds: number;
  position: number;
  is_preview: boolean;
}

interface SeedProgram {
  trainer_id: string;
  slug: string;
  title: string;
  short_tagline: string;
  description: string;
  category: "Strength" | "Mobility" | "Conditioning" | "HIIT";
  level: "Beginner" | "Intermediate" | "Advanced" | "All Levels";
  cover_image_url: string;
  price_cents: number;
  published: boolean;
  outcomes: string[];
  equipment: string[];
  lessons: SeedLesson[];
}

const SEED_TRAINERS: SeedTrainer[] = [
  {
    id: "trainer-marcus",
    display_name: "Marcus Vance",
    email: "marcus@repwise.fit",
    avatar_url: "/images/coach-marcus.jpg",
    headline: "Strength & Hypertrophy Coach · Former D1 S&C Specialist",
    specialty: "Strength & Hypertrophy",
    bio: "I coach busy professionals and competitive athletes to add lean muscle without beating up their joints. Every block balances progressive compound lifts with crisp mechanical execution.",
    session_rate_cents: 9500,
    location: "New York, NY",
    credentials: ["CSCS Certified", "Former D1 Strength Coach", "10+ Years Coaching"],
    response_time: "Replies in ~15 min",
  },
  {
    id: "trainer-elena",
    display_name: "Elena Rostova",
    email: "elena@repwise.fit",
    avatar_url: "/images/coach-elena.jpg",
    headline: "Athletic Mobility & Corrective Movement Specialist",
    specialty: "Mobility & Recovery",
    bio: "Stiff hips, locked thoracic spine, or nagging shoulder tightness hold back every lift. My protocols combine end-range strength with breath-led flow so you move effortlessly.",
    session_rate_cents: 8500,
    location: "Los Angeles, CA",
    credentials: ["FRCms Mobility Specialist", "RYT-500 Athletic Flow", "Pre-Hab Coach"],
    response_time: "Replies in ~20 min",
  },
  {
    id: "trainer-kenji",
    display_name: "Kenji Sato",
    email: "kenji@repwise.fit",
    avatar_url: "/images/coach-kenji.jpg",
    headline: "Kettlebell Power & Conditioning Architect",
    specialty: "Kettlebell & Conditioning",
    bio: "Minimalist equipment, maximal athletic output. I build explosive hinge power, iron grip stamina, and real-world work capacity using precision kettlebell progressions.",
    session_rate_cents: 11000,
    location: "Seattle, WA",
    credentials: ["SFG II Kettlebell Instructor", "USA Weightlifting L2", "Hybrid Coach"],
    response_time: "Replies in ~10 min",
  },
  {
    id: "trainer-maya",
    display_name: "Maya Lin-Okafor",
    email: "maya@repwise.fit",
    avatar_url: "/images/coach-maya.jpg",
    headline: "Hybrid Athlete HIIT & Endurance Coach · 2:48 Marathoner",
    specialty: "HIIT & Hybrid Endurance",
    bio: "Build an engine that never redlines without sacrificing strength. My intervals and sprint-mechanics blocks are structured around measurable heart-rate zones and recovery.",
    session_rate_cents: 9000,
    location: "Chicago, IL",
    credentials: ["USATF Level 2", "EXOS Performance Specialist", "Sub-2:50 Marathoner"],
    response_time: "Replies in ~25 min",
  },
];

const SEED_PROGRAMS: SeedProgram[] = [
  {
    trainer_id: "trainer-marcus",
    slug: "barbell-hypertrophy-blueprint",
    title: "Barbell Hypertrophy Blueprint",
    short_tagline: "Structured 4-day progressive overload for dense athletic muscle.",
    description:
      "Master bracing, bar path, and tempo across the big compound patterns while targeting lagging upper-back and posterior-chain development. Every lesson breaks down exact setup cues, common faults, and load progression.",
    category: "Strength",
    level: "Intermediate",
    cover_image_url: "/images/program-strength.jpg",
    price_cents: 7900,
    published: true,
    outcomes: [
      "Dial in pain-free squat, hinge, and press mechanics",
      "Progress working loads systematically across 8 weeks",
      "Build balanced upper-back, glute, and arm hypertrophy",
    ],
    equipment: ["Barbell & Rack", "Dumbbells", "Adjustable Bench"],
    lessons: [
      {
        title: "Bracing, Bar Path & Warm-Up Primer",
        description:
          "Establish 360-degree intra-abdominal pressure and dial in your 6-minute ramp-up sequence before touching working weight.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-strength.jpg",
        duration_seconds: 512,
        position: 1,
        is_preview: true,
      },
      {
        title: "Lower Body Power: Squat Depth & Tempo Control",
        description:
          "Learn foot tripod stability, knee tracking, and 3-1-1 eccentric tempo execution for quad and glute stimulus.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-strength.jpg",
        duration_seconds: 745,
        position: 2,
        is_preview: false,
      },
      {
        title: "Upper Push Architecture: Incline & Overhead Stability",
        description:
          "Scapular positioning on bench and overhead presses so your delts and pecs do the work without shoulder impingement.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-strength.jpg",
        duration_seconds: 684,
        position: 3,
        is_preview: false,
      },
      {
        title: "Posterior Chain & Romanian Deadlift Mastery",
        description:
          "Unlock hamstring tension, crisp hip-hinge leverage, and lats-locked barbell control on every rep.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-strength.jpg",
        duration_seconds: 620,
        position: 4,
        is_preview: false,
      },
      {
        title: "Deload Week & Progressive Overload Audit",
        description:
          "How to read fatigue markers, adjust RPE targets, and transition cleanly into your next mesocycle.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-strength.jpg",
        duration_seconds: 495,
        position: 5,
        is_preview: false,
      },
    ],
  },
  {
    trainer_id: "trainer-elena",
    slug: "daily-mobility-joint-reset",
    title: "Daily Mobility & Joint Reset",
    short_tagline: "15-minute end-range flows for hips, shoulders, and spine.",
    description:
      "Designed for lifters and desk-bound athletes alike. Build active range of motion through controlled articular rotations, loaded stretching, and nervous-system down-regulation.",
    category: "Mobility",
    level: "All Levels",
    cover_image_url: "/images/program-mobility.jpg",
    price_cents: 4900,
    published: true,
    outcomes: [
      "Open deep hip internal/external rotation for deeper squats",
      "Restore overhead thoracic extension without low-back arch",
      "Follow plug-and-play 15-minute morning and post-lift routines",
    ],
    equipment: ["Yoga Mat", "Foam Roller", "Light Band"],
    lessons: [
      {
        title: "Morning Spine & Ribcage Decompression Flow",
        description:
          "Wake up thoracic rotation and nasal breathing mechanics in 10 effortless minutes.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-mobility.jpg",
        duration_seconds: 590,
        position: 1,
        is_preview: true,
      },
      {
        title: "90/90 Hip Capsule Strength & Active Range",
        description:
          "Move past passive stretching with PAILs/RAILs contractions that actually stick between sessions.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-mobility.jpg",
        duration_seconds: 810,
        position: 2,
        is_preview: false,
      },
      {
        title: "Overhead Shoulder & Scapular Glide",
        description:
          "Eliminate pinching during presses and pull-ups with targeted serratus and rotator cuff control.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-mobility.jpg",
        duration_seconds: 660,
        position: 3,
        is_preview: false,
      },
      {
        title: "Ankle Dorsiflexion & Deep Squat Hold",
        description:
          "Unlock heel-down squat comfort with loaded knee-over-toe prep and calf-soleus tissue work.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-mobility.jpg",
        duration_seconds: 540,
        position: 4,
        is_preview: false,
      },
    ],
  },
  {
    trainer_id: "trainer-kenji",
    slug: "kettlebell-power-engine",
    title: "Kettlebell Power Engine",
    short_tagline: "Explosive hinge power and full-body conditioning with one bell.",
    description:
      "Build crisp hardstyle swings, Turkish get-ups, clean-and-press ladders, and brutal EMOM finishers that torch calories and build forged athletic density in 35 minutes.",
    category: "Conditioning",
    level: "Intermediate",
    cover_image_url: "/images/program-conditioning.jpg",
    price_cents: 6900,
    published: true,
    outcomes: [
      "Perfect hardstyle hip snap without lower-back fatigue",
      "Master clean, rack position, and strict overhead press",
      "Execute scalable 30-minute conditioning EMOMs anywhere",
    ],
    equipment: ["1–2 Kettlebells (16kg–24kg)"],
    lessons: [
      {
        title: "The Hardstyle Swing: Hip Snap & Timing",
        description:
          "Fix the #1 squat-swing error and generate crisp ballistic power from your glutes and lats.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-conditioning.jpg",
        duration_seconds: 545,
        position: 1,
        is_preview: true,
      },
      {
        title: "Clean & Rack Mechanics Without Wrist Bang",
        description:
          "Tame the arc of the bell so every clean lands whisper-quiet in your rack position.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-conditioning.jpg",
        duration_seconds: 630,
        position: 2,
        is_preview: false,
      },
      {
        title: "Turkish Get-Up Breakdown: 7 Checkpoints",
        description:
          "Step-by-step overhead shoulder stability and core integration from floor to standing.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-conditioning.jpg",
        duration_seconds: 780,
        position: 3,
        is_preview: false,
      },
      {
        title: "20-Minute Athletic Power EMOM Finisher",
        description:
          "Follow-along conditioning session pairing swings, goblet squats, and push-up ladders.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-conditioning.jpg",
        duration_seconds: 1200,
        position: 4,
        is_preview: false,
      },
    ],
  },
  {
    trainer_id: "trainer-maya",
    slug: "hybrid-athlete-hiit-lab",
    title: "Hybrid Athlete HIIT Lab",
    short_tagline: "VO2 max intervals, plyometrics, and relentless athletic speed.",
    description:
      "Stop doing random circuits. Learn structured threshold intervals, elastic plyometric progressions, and sprint acceleration drills that push your aerobic ceiling higher every week.",
    category: "HIIT",
    level: "Advanced",
    cover_image_url: "/images/program-hiit.jpg",
    price_cents: 8900,
    published: true,
    outcomes: [
      "Increase VO2 max and repeat-sprint recovery rate",
      "Develop springy landing mechanics and explosive box power",
      "Balance high-output HIIT alongside heavy lifting days",
    ],
    equipment: ["Plyo Box", "Open Turf or Track", "Timer"],
    lessons: [
      {
        title: "Plyometric Landing Mechanics & Tendon Prep",
        description:
          "Absorb force cleanly and prime your Achilles and knees before explosive jump sessions.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-hiit.jpg",
        duration_seconds: 480,
        position: 1,
        is_preview: true,
      },
      {
        title: "4x4 Norwegian VO2 Max Interval Protocol",
        description:
          "Exact pacing targets, heart-rate guardrails, and recovery breathing between high-output rounds.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-hiit.jpg",
        duration_seconds: 710,
        position: 2,
        is_preview: false,
      },
      {
        title: "Explosive Acceleration & Deceleration Drills",
        description:
          "First-step shin angles, arm drive, and multi-directional braking drills for athletic agility.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-hiit.jpg",
        duration_seconds: 650,
        position: 3,
        is_preview: false,
      },
      {
        title: "Hybrid Conditioning Benchmark Test",
        description:
          "Score your anaerobic capacity and set your training zones for the next 6-week block.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-hiit.jpg",
        duration_seconds: 890,
        position: 4,
        is_preview: false,
      },
    ],
  },
  {
    trainer_id: "trainer-marcus",
    slug: "upper-body-strength-system",
    title: "Upper Body Strength System",
    short_tagline: "Pull-up strength, sculpted shoulders, and rock-solid posture.",
    description:
      "Built for beginners and returning lifters wanting crisp upper-body fundamentals. Progress from assisted pull-ups and dumbbell presses to strict bodyweight mastery.",
    category: "Strength",
    level: "Beginner",
    cover_image_url: "/images/program-upper.jpg",
    price_cents: 5900,
    published: true,
    outcomes: [
      "Build strict pull-up and push-up strength with clear progressions",
      "Strengthen mid-back and rear delts for athletic posture",
      "Follow 3 focused 40-minute weekly sessions",
    ],
    equipment: ["Pull-Up Bar", "Dumbbells", "Resistance Bands"],
    lessons: [
      {
        title: "Scapular Control & First Strict Pull-Up Path",
        description:
          "Build dead-hang tolerance, active scap pulls, and smooth eccentric reps.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-upper.jpg",
        duration_seconds: 465,
        position: 1,
        is_preview: true,
      },
      {
        title: "Dumbbell Press & Horizontal Row Balance",
        description:
          "Pair pushing and pulling ratios properly so your shoulders stay bulletproof.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-upper.jpg",
        duration_seconds: 615,
        position: 2,
        is_preview: false,
      },
      {
        title: "Arm & Grip Density Supersets",
        description:
          "High-efficiency biceps, triceps, and forearm finishers without wasted junk volume.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-upper.jpg",
        duration_seconds: 530,
        position: 3,
        is_preview: false,
      },
    ],
  },
  {
    trainer_id: "trainer-elena",
    slug: "athletic-core-recovery-flow",
    title: "Athletic Core & Recovery Flow",
    short_tagline: "Anti-rotation core resilience paired with nervous-system reset.",
    description:
      "Replace endless crunches with hollow-body tension, rotational control, and active recovery flows you can stack on rest days or after heavy lower-body training.",
    category: "Mobility",
    level: "Beginner",
    cover_image_url: "/images/program-core.jpg",
    price_cents: 4500,
    published: true,
    outcomes: [
      "Build deep core stability that protects your lower back",
      "Accelerate soreness recovery between hard training days",
      "Improve diaphragmatic breathing and sleep readiness",
    ],
    equipment: ["Yoga Mat", "Light Resistance Band"],
    lessons: [
      {
        title: "Dead-Bug Progression & Rib-Pelvis Stack",
        description:
          "Learn to generate genuine anterior core tension while keeping your breathing calm and smooth.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-core.jpg",
        duration_seconds: 440,
        position: 1,
        is_preview: true,
      },
      {
        title: "Anti-Rotation Pallof & Side-Plank Ladder",
        description:
          "Target obliques and lateral hip stability for athletic transfer.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-core.jpg",
        duration_seconds: 580,
        position: 2,
        is_preview: false,
      },
      {
        title: "Evening Down-Regulation Stretch Sequence",
        description:
          "12-minute restorative flow designed to shift your nervous system into recovery mode.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-core.jpg",
        duration_seconds: 720,
        position: 3,
        is_preview: false,
      },
    ],
  },
];

async function seed() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED?.trim() ||
    process.env.DATABASE_URL?.trim();

  if (!connectionString || !connectionString.startsWith("postgres")) {
    console.error(
      "Missing DATABASE_URL_UNPOOLED or DATABASE_URL. Populate .env before running db:seed."
    );
    process.exit(1);
  }

  const pool = new Pool({ connectionString });
  const db = drizzle(pool, { schema });

  try {
    console.log("Seeding Repwise starter trainers...");
    for (const trainer of SEED_TRAINERS) {
      await db
        .insert(schema.profiles)
        .values({
          id: trainer.id,
          role: "trainer",
          display_name: trainer.display_name,
          email: trainer.email,
          avatar_url: trainer.avatar_url,
          headline: trainer.headline,
          specialty: trainer.specialty,
          bio: trainer.bio,
          session_rate_cents: trainer.session_rate_cents,
          location: trainer.location,
          credentials: trainer.credentials,
          response_time: trainer.response_time,
        })
        .onConflictDoNothing({ target: schema.profiles.id });
    }

    console.log("Seeding Repwise starter programs & lessons...");
    for (const prog of SEED_PROGRAMS) {
      const existing = await db
        .select({ id: schema.programs.id })
        .from(schema.programs)
        .where(eq(schema.programs.slug, prog.slug))
        .limit(1);

      let programId = existing[0]?.id;

      if (!programId) {
        const [inserted] = await db
          .insert(schema.programs)
          .values({
            trainer_id: prog.trainer_id,
            slug: prog.slug,
            title: prog.title,
            short_tagline: prog.short_tagline,
            description: prog.description,
            category: prog.category,
            level: prog.level,
            cover_image_url: prog.cover_image_url,
            price_cents: prog.price_cents,
            published: prog.published,
            outcomes: prog.outcomes,
            equipment: prog.equipment,
          })
          .returning({ id: schema.programs.id });

        programId = inserted.id;
      }

      const existingLessons = await db
        .select({ id: schema.lessons.id })
        .from(schema.lessons)
        .where(eq(schema.lessons.program_id, programId));

      if (existingLessons.length === 0) {
        await db.insert(schema.lessons).values(
          prog.lessons.map((lesson) => ({
            program_id: programId,
            title: lesson.title,
            description: lesson.description,
            video_url: lesson.video_url,
            poster_url: lesson.poster_url,
            duration_seconds: lesson.duration_seconds,
            position: lesson.position,
            is_preview: lesson.is_preview,
          }))
        );
      }
    }

    console.log("Seed completed successfully.");
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
