export type UserRole = "client" | "trainer";

export interface Profile {
  id: string;
  role: UserRole;
  display_name: string;
  email: string;
  avatar_url: string;
  headline: string;
  specialty: string;
  bio: string;
  session_rate_cents: number;
  location: string;
  credentials: string[];
  clients_coached: number;
  response_time: string;
  created_at: string;
}

export type ProgramCategory =
  | "Strength"
  | "Mobility"
  | "Conditioning"
  | "HIIT";

export type ProgramLevel = "Beginner" | "Intermediate" | "Advanced" | "All Levels";

export interface Lesson {
  id: string;
  program_id: string;
  title: string;
  description: string;
  video_url: string;
  poster_url: string;
  duration_seconds: number;
  position: number;
  is_preview: boolean;
}

export interface Program {
  id: string;
  trainer_id: string;
  slug: string;
  title: string;
  short_tagline: string;
  description: string;
  category: ProgramCategory;
  level: ProgramLevel;
  cover_image_url: string;
  price_cents: number;
  published: boolean;
  enrolled_count: number;
  outcomes: string[];
  equipment: string[];
  lessons: Lesson[];
  created_at: string;
}

export interface Enrollment {
  id: string;
  client_id: string;
  client_name: string;
  client_email: string;
  client_avatar: string;
  program_id: string;
  trainer_id: string;
  price_paid_cents: number;
  completed_lesson_ids: string[];
  created_at: string;
}

export interface Booking {
  id: string;
  client_id: string;
  client_name: string;
  client_avatar: string;
  trainer_id: string;
  scheduled_at: string;
  date_label: string;
  time_label: string;
  duration_minutes: number;
  price_paid_cents: number;
  status: "confirmed" | "completed" | "cancelled";
  stream_call_id: string;
  focus_note: string;
}

export interface Payment {
  id: string;
  payer_name: string;
  payer_avatar: string;
  trainer_id: string;
  kind: "program" | "booking";
  item_title: string;
  amount_cents: number;
  status: "paid";
  created_at_label: string;
}

export interface ChatReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ChatReplyItem {
  id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar: string;
  text: string;
  time: string;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar: string;
  text: string;
  time: string;
  reactions: ChatReaction[];
  quoted?: {
    sender_name: string;
    text: string;
  };
  thread_replies?: ChatReplyItem[];
}

export interface ChatConversation {
  id: string;
  participant_id: string;
  participant_name: string;
  participant_role: UserRole;
  participant_specialty: string;
  participant_avatar: string;
  online: boolean;
  unread_count: number;
  active_booking_id?: string;
  last_message_time: string;
  messages: ChatMessage[];
}

export const DEMO_CLIENT: Profile = {
  id: "client-jordan",
  role: "client",
  display_name: "Jordan Ellis",
  email: "jordan@repwise.fit",
  avatar_url: "/images/coach-kenji.jpg",
  headline: "Training for lean strength & hybrid performance",
  specialty: "Strength & Mobility",
  bio: "Building consistent 4-day strength habits while unlocking hip and shoulder mobility.",
  session_rate_cents: 0,
  location: "Austin, TX",
  credentials: [],
  clients_coached: 0,
  response_time: "Online",
  created_at: "2026-10-12T09:00:00Z",
};

export const TRAINERS: Profile[] = [
  {
    id: "trainer-marcus",
    role: "trainer",
    display_name: "Marcus Vance",
    email: "marcus@repwise.fit",
    avatar_url: "/images/coach-marcus.jpg",
    headline: "Strength & Hypertrophy Coach · Former D1 S&C Specialist",
    specialty: "Strength & Hypertrophy",
    bio: "I coach busy professionals and competitive athletes to add lean muscle without beating up their joints. Every block balances progressive compound lifts with crisp mechanical execution.",
    session_rate_cents: 9500,
    location: "New York, NY",
    credentials: ["CSCS Certified", "Former D1 Strength Coach", "10+ Years Coaching"],
    clients_coached: 420,
    response_time: "Replies in ~15 min",
    created_at: "2026-06-01T10:00:00Z",
  },
  {
    id: "trainer-elena",
    role: "trainer",
    display_name: "Elena Rostova",
    email: "elena@repwise.fit",
    avatar_url: "/images/coach-elena.jpg",
    headline: "Athletic Mobility & Corrective Movement Specialist",
    specialty: "Mobility & Recovery",
    bio: "Stiff hips, locked thoracic spine, or nagging shoulder tightness hold back every lift. My protocols combine end-range strength with breath-led flow so you move effortlessly.",
    session_rate_cents: 8500,
    location: "Los Angeles, CA",
    credentials: ["FRCms Mobility Specialist", "RYT-500 Athletic Flow", "Pre-Hab Coach"],
    clients_coached: 380,
    response_time: "Replies in ~20 min",
    created_at: "2026-06-14T10:00:00Z",
  },
  {
    id: "trainer-kenji",
    role: "trainer",
    display_name: "Kenji Sato",
    email: "kenji@repwise.fit",
    avatar_url: "/images/coach-kenji.jpg",
    headline: "Kettlebell Power & Conditioning Architect",
    specialty: "Kettlebell & Conditioning",
    bio: "Minimalist equipment, maximal athletic output. I build explosive hinge power, iron grip stamina, and real-world work capacity using precision kettlebell progressions.",
    session_rate_cents: 11000,
    location: "Seattle, WA",
    credentials: ["SFG II Kettlebell Instructor", "USA Weightlifting L2", "Hybrid Coach"],
    clients_coached: 295,
    response_time: "Replies in ~10 min",
    created_at: "2026-07-02T10:00:00Z",
  },
  {
    id: "trainer-maya",
    role: "trainer",
    display_name: "Maya Lin-Okafor",
    email: "maya@repwise.fit",
    avatar_url: "/images/coach-maya.jpg",
    headline: "Hybrid Athlete HIIT & Endurance Coach · 2:48 Marathoner",
    specialty: "HIIT & Hybrid Endurance",
    bio: "Build an engine that never redlines without sacrificing strength. My intervals and sprint-mechanics blocks are structured around measurable heart-rate zones and recovery.",
    session_rate_cents: 9000,
    location: "Chicago, IL",
    credentials: ["USATF Level 2", "EXOS Performance Specialist", "Sub-2:50 Marathoner"],
    clients_coached: 340,
    response_time: "Replies in ~25 min",
    created_at: "2026-07-19T10:00:00Z",
  },
];

export const PROGRAMS: Program[] = [
  {
    id: "prog-barbell-hypertrophy",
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
    enrolled_count: 148,
    outcomes: [
      "Dial in pain-free squat, hinge, and press mechanics",
      "Progress working loads systematically across 8 weeks",
      "Build balanced upper-back, glute, and arm hypertrophy",
    ],
    equipment: ["Barbell & Rack", "Dumbbells", "Adjustable Bench"],
    created_at: "2026-09-10T10:00:00Z",
    lessons: [
      {
        id: "les-bh-1",
        program_id: "prog-barbell-hypertrophy",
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
        id: "les-bh-2",
        program_id: "prog-barbell-hypertrophy",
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
        id: "les-bh-3",
        program_id: "prog-barbell-hypertrophy",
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
        id: "les-bh-4",
        program_id: "prog-barbell-hypertrophy",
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
        id: "les-bh-5",
        program_id: "prog-barbell-hypertrophy",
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
    id: "prog-mobility-reset",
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
    enrolled_count: 214,
    outcomes: [
      "Open deep hip internal/external rotation for deeper squats",
      "Restore overhead thoracic extension without low-back arch",
      "Follow plug-and-play 15-minute morning and post-lift routines",
    ],
    equipment: ["Yoga Mat", "Foam Roller", "Light Band"],
    created_at: "2026-09-18T10:00:00Z",
    lessons: [
      {
        id: "les-mr-1",
        program_id: "prog-mobility-reset",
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
        id: "les-mr-2",
        program_id: "prog-mobility-reset",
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
        id: "les-mr-3",
        program_id: "prog-mobility-reset",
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
        id: "les-mr-4",
        program_id: "prog-mobility-reset",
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
    id: "prog-kettlebell-engine",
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
    enrolled_count: 112,
    outcomes: [
      "Perfect hardstyle hip snap without lower-back fatigue",
      "Master clean, rack position, and strict overhead press",
      "Execute scalable 30-minute conditioning EMOMs anywhere",
    ],
    equipment: ["1–2 Kettlebells (16kg–24kg)"],
    created_at: "2026-10-01T10:00:00Z",
    lessons: [
      {
        id: "les-kb-1",
        program_id: "prog-kettlebell-engine",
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
        id: "les-kb-2",
        program_id: "prog-kettlebell-engine",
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
        id: "les-kb-3",
        program_id: "prog-kettlebell-engine",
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
        id: "les-kb-4",
        program_id: "prog-kettlebell-engine",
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
    id: "prog-hybrid-hiit",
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
    enrolled_count: 96,
    outcomes: [
      "Increase VO2 max and repeat-sprint recovery rate",
      "Develop springy landing mechanics and explosive box power",
      "Balance high-output HIIT alongside heavy lifting days",
    ],
    equipment: ["Plyo Box", "Open Turf or Track", "Timer"],
    created_at: "2026-10-15T10:00:00Z",
    lessons: [
      {
        id: "les-hi-1",
        program_id: "prog-hybrid-hiit",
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
        id: "les-hi-2",
        program_id: "prog-hybrid-hiit",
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
        id: "les-hi-3",
        program_id: "prog-hybrid-hiit",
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
        id: "les-hi-4",
        program_id: "prog-hybrid-hiit",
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
    id: "prog-upper-foundation",
    trainer_id: "trainer-marcus",
    slug: "upper-body-strength-system",
    title: "Upper Body Strength System",
    short_tagline: "Pull-up strength, sculpted shoulders, and rock-solid posture.",
    description:
      "Built for beginners and returning lifters wanting crisp upper-body fundamentals. Progress from assisted pull-ups and dumbbell presses to strict bodyweight mastery.",
    category: "Strength",
    level: "Beginner",
    cover_image_url: "/images/program-strength.jpg",
    price_cents: 5900,
    published: true,
    enrolled_count: 89,
    outcomes: [
      "Build strict pull-up and push-up strength with clear progressions",
      "Strengthen mid-back and rear delts for athletic posture",
      "Follow 3 focused 40-minute weekly sessions",
    ],
    equipment: ["Pull-Up Bar", "Dumbbells", "Resistance Bands"],
    created_at: "2026-11-02T10:00:00Z",
    lessons: [
      {
        id: "les-uf-1",
        program_id: "prog-upper-foundation",
        title: "Scapular Control & First Strict Pull-Up Path",
        description:
          "Build dead-hang tolerance, active scap pulls, and smooth eccentric reps.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-strength.jpg",
        duration_seconds: 465,
        position: 1,
        is_preview: true,
      },
      {
        id: "les-uf-2",
        program_id: "prog-upper-foundation",
        title: "Dumbbell Press & Horizontal Row Balance",
        description:
          "Pair pushing and pulling ratios properly so your shoulders stay bulletproof.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-strength.jpg",
        duration_seconds: 615,
        position: 2,
        is_preview: false,
      },
      {
        id: "les-uf-3",
        program_id: "prog-upper-foundation",
        title: "Arm & Grip Density Supersets",
        description:
          "High-efficiency biceps, triceps, and forearm finishers without wasted junk volume.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-strength.jpg",
        duration_seconds: 530,
        position: 3,
        is_preview: false,
      },
    ],
  },
  {
    id: "prog-core-recovery",
    trainer_id: "trainer-elena",
    slug: "athletic-core-recovery-flow",
    title: "Athletic Core & Recovery Flow",
    short_tagline: "Anti-rotation core resilience paired with nervous-system reset.",
    description:
      "Replace endless crunches with hollow-body tension, rotational control, and active recovery flows you can stack on rest days or after heavy lower-body training.",
    category: "Mobility",
    level: "Beginner",
    cover_image_url: "/images/program-mobility.jpg",
    price_cents: 4500,
    published: true,
    enrolled_count: 131,
    outcomes: [
      "Build deep core stability that protects your lower back",
      "Accelerate soreness recovery between hard training days",
      "Improve diaphragmatic breathing and sleep readiness",
    ],
    equipment: ["Yoga Mat", "Light Resistance Band"],
    created_at: "2026-11-20T10:00:00Z",
    lessons: [
      {
        id: "les-cr-1",
        program_id: "prog-core-recovery",
        title: "Dead-Bug Progression & Rib-Pelvis Stack",
        description:
          "Learn to generate genuine anterior core tension while keeping your breathing calm and smooth.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-mobility.jpg",
        duration_seconds: 440,
        position: 1,
        is_preview: true,
      },
      {
        id: "les-cr-2",
        program_id: "prog-core-recovery",
        title: "Anti-Rotation Pallof & Side-Plank Ladder",
        description:
          "Target obliques and lateral hip stability for athletic transfer.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-mobility.jpg",
        duration_seconds: 580,
        position: 2,
        is_preview: false,
      },
      {
        id: "les-cr-3",
        program_id: "prog-core-recovery",
        title: "Evening Down-Regulation Stretch Sequence",
        description:
          "12-minute restorative flow designed to shift your nervous system into recovery mode.",
        video_url: "https://ik.imagekit.io/demo/sample-video.mp4",
        poster_url: "/images/program-mobility.jpg",
        duration_seconds: 720,
        position: 3,
        is_preview: false,
      },
    ],
  },
];

export const CLIENT_ENROLLMENTS: Enrollment[] = [
  {
    id: "enr-1",
    client_id: "client-jordan",
    client_name: "Jordan Ellis",
    client_email: "jordan@repwise.fit",
    client_avatar: "/images/coach-kenji.jpg",
    program_id: "prog-barbell-hypertrophy",
    trainer_id: "trainer-marcus",
    price_paid_cents: 7900,
    completed_lesson_ids: ["les-bh-1", "les-bh-2", "les-bh-3"],
    created_at: "2026-12-18T14:20:00Z",
  },
  {
    id: "enr-2",
    client_id: "client-jordan",
    client_name: "Jordan Ellis",
    client_email: "jordan@repwise.fit",
    client_avatar: "/images/coach-kenji.jpg",
    program_id: "prog-mobility-reset",
    trainer_id: "trainer-elena",
    price_paid_cents: 4900,
    completed_lesson_ids: ["les-mr-1"],
    created_at: "2026-12-22T09:10:00Z",
  },
];

export const BOOKINGS: Booking[] = [
  {
    id: "bk-101",
    client_id: "client-jordan",
    client_name: "Jordan Ellis",
    client_avatar: "/images/coach-kenji.jpg",
    trainer_id: "trainer-marcus",
    scheduled_at: "2026-12-29T16:00:00Z",
    date_label: "Tomorrow · Dec 29",
    time_label: "4:00 PM – 5:00 PM",
    duration_minutes: 60,
    price_paid_cents: 9500,
    status: "confirmed",
    stream_call_id: "repwise-booking-bk-101",
    focus_note: "Barbell squat depth form check & Week 4 load adjustment",
  },
  {
    id: "bk-102",
    client_id: "client-jordan",
    client_name: "Jordan Ellis",
    client_avatar: "/images/coach-kenji.jpg",
    trainer_id: "trainer-elena",
    scheduled_at: "2026-12-31T14:00:00Z",
    date_label: "Thu · Dec 31",
    time_label: "2:00 PM – 3:00 PM",
    duration_minutes: 60,
    price_paid_cents: 8500,
    status: "confirmed",
    stream_call_id: "repwise-booking-bk-102",
    focus_note: "Overhead shoulder mobility screening + daily warm-up",
  },
  {
    id: "bk-103",
    client_id: "client-devon",
    client_name: "Devon Brooks",
    client_avatar: "/images/coach-maya.jpg",
    trainer_id: "trainer-marcus",
    scheduled_at: "2026-12-30T11:00:00Z",
    date_label: "Wed · Dec 30",
    time_label: "11:00 AM – 12:00 PM",
    duration_minutes: 60,
    price_paid_cents: 9500,
    status: "confirmed",
    stream_call_id: "repwise-booking-bk-103",
    focus_note: "Deadlift lockout mechanics & hypertrophy block review",
  },
];

export const TRAINER_ROSTER: Enrollment[] = [
  ...CLIENT_ENROLLMENTS.filter((e) => e.trainer_id === "trainer-marcus"),
  {
    id: "enr-3",
    client_id: "client-devon",
    client_name: "Devon Brooks",
    client_email: "devon.brooks@example.com",
    client_avatar: "/images/coach-maya.jpg",
    program_id: "prog-barbell-hypertrophy",
    trainer_id: "trainer-marcus",
    price_paid_cents: 7900,
    completed_lesson_ids: ["les-bh-1", "les-bh-2", "les-bh-3", "les-bh-4", "les-bh-5"],
    created_at: "2026-12-10T11:30:00Z",
  },
  {
    id: "enr-4",
    client_id: "client-priya",
    client_name: "Priya Nair",
    client_email: "priya.nair@example.com",
    client_avatar: "/images/coach-elena.jpg",
    program_id: "prog-upper-foundation",
    trainer_id: "trainer-marcus",
    price_paid_cents: 5900,
    completed_lesson_ids: ["les-uf-1", "les-uf-2"],
    created_at: "2026-12-24T17:45:00Z",
  },
  {
    id: "enr-5",
    client_id: "client-lucas",
    client_name: "Lucas Meyer",
    client_email: "lucas.m@example.com",
    client_avatar: "/images/coach-marcus.jpg",
    program_id: "prog-barbell-hypertrophy",
    trainer_id: "trainer-marcus",
    price_paid_cents: 7900,
    completed_lesson_ids: ["les-bh-1"],
    created_at: "2026-12-27T08:15:00Z",
  },
];

export const INITIAL_TRAINER_PAYMENTS: Payment[] = [
  {
    id: "pay-1",
    payer_name: "Jordan Ellis",
    payer_avatar: "/images/coach-kenji.jpg",
    trainer_id: "trainer-marcus",
    kind: "booking",
    item_title: "60-Min 1-on-1 Coaching Session",
    amount_cents: 9500,
    status: "paid",
    created_at_label: "2 hours ago",
  },
  {
    id: "pay-2",
    payer_name: "Lucas Meyer",
    payer_avatar: "/images/coach-marcus.jpg",
    trainer_id: "trainer-marcus",
    kind: "program",
    item_title: "Barbell Hypertrophy Blueprint",
    amount_cents: 7900,
    status: "paid",
    created_at_label: "Yesterday",
  },
  {
    id: "pay-3",
    payer_name: "Devon Brooks",
    payer_avatar: "/images/coach-maya.jpg",
    trainer_id: "trainer-marcus",
    kind: "booking",
    item_title: "60-Min 1-on-1 Coaching Session",
    amount_cents: 9500,
    status: "paid",
    created_at_label: "2 days ago",
  },
  {
    id: "pay-4",
    payer_name: "Priya Nair",
    payer_avatar: "/images/coach-elena.jpg",
    trainer_id: "trainer-marcus",
    kind: "program",
    item_title: "Upper Body Strength System",
    amount_cents: 5900,
    status: "paid",
    created_at_label: "4 days ago",
  },
];

export const MONTHLY_EARNINGS_DATA = [
  { month: "Jul", revenue: 2140 },
  { month: "Aug", revenue: 2680 },
  { month: "Sep", revenue: 3120 },
  { month: "Oct", revenue: 3590 },
  { month: "Nov", revenue: 4180 },
  { month: "Dec", revenue: 4820 },
];

export const BOOKED_SLOTS_BY_TRAINER: Record<string, Record<string, string[]>> = {
  "trainer-marcus": {
    "2026-12-29": ["11:00", "16:00"],
    "2026-12-30": ["09:00", "11:00"],
    "2026-12-31": ["14:00"],
  },
  "trainer-elena": {
    "2026-12-29": ["09:00", "14:00"],
    "2026-12-31": ["14:00", "18:00"],
  },
  "trainer-kenji": {
    "2026-12-29": ["16:00"],
    "2026-12-30": ["14:00", "16:00"],
  },
  "trainer-maya": {
    "2026-12-29": ["11:00"],
    "2026-12-30": ["09:00", "18:00"],
  },
};

export const INITIAL_CONVERSATIONS: ChatConversation[] = [
  {
    id: "conv-marcus",
    participant_id: "trainer-marcus",
    participant_name: "Marcus Vance",
    participant_role: "trainer",
    participant_specialty: "Strength & Hypertrophy",
    participant_avatar: "/images/coach-marcus.jpg",
    online: true,
    unread_count: 1,
    active_booking_id: "bk-101",
    last_message_time: "10:42 AM",
    messages: [
      {
        id: "m-1",
        sender_id: "trainer-marcus",
        sender_name: "Marcus Vance",
        sender_avatar: "/images/coach-marcus.jpg",
        text: "Welcome to Barbell Hypertrophy Blueprint! Watched your progress through Lesson 3 — how did the 3-1-1 tempo squats feel on your knees?",
        time: "10:15 AM",
        reactions: [
          { emoji: "🔥", count: 1, reactedByMe: true },
          { emoji: "💪", count: 1, reactedByMe: false },
        ],
        thread_replies: [
          {
            id: "tr-1",
            sender_id: "client-jordan",
            sender_name: "Jordan Ellis",
            sender_avatar: "/images/coach-kenji.jpg",
            text: "Way cleaner than my usual pace! Pausing at the bottom forced me to stay balanced over midfoot.",
            time: "10:18 AM",
          },
          {
            id: "tr-2",
            sender_id: "trainer-marcus",
            sender_name: "Marcus Vance",
            sender_avatar: "/images/coach-marcus.jpg",
            text: "Exactly what we want. Keep that same heel pressure when we test 185 lbs tomorrow.",
            time: "10:21 AM",
          },
        ],
      },
      {
        id: "m-2",
        sender_id: "client-jordan",
        sender_name: "Jordan Ellis",
        sender_avatar: "/images/coach-kenji.jpg",
        text: "Just booked our 1-on-1 session for tomorrow at 4 PM! Should I bring lifting shoes or flat soles for the form check?",
        time: "10:34 AM",
        reactions: [{ emoji: "👏", count: 1, reactedByMe: false }],
      },
      {
        id: "m-3",
        sender_id: "trainer-marcus",
        sender_name: "Marcus Vance",
        sender_avatar: "/images/coach-marcus.jpg",
        text: "Bring your flat soles first so we can check raw ankle dorsiflexion, then we'll compare with heeled lifters. Set your camera at a 45° front-side angle before joining the call.",
        time: "10:42 AM",
        quoted: {
          sender_name: "Jordan Ellis",
          text: "Should I bring lifting shoes or flat soles for the form check?",
        },
        reactions: [{ emoji: "✅", count: 1, reactedByMe: true }],
      },
    ],
  },
  {
    id: "conv-elena",
    participant_id: "trainer-elena",
    participant_name: "Elena Rostova",
    participant_role: "trainer",
    participant_specialty: "Mobility & Recovery",
    participant_avatar: "/images/coach-elena.jpg",
    online: true,
    unread_count: 0,
    active_booking_id: "bk-102",
    last_message_time: "Yesterday",
    messages: [
      {
        id: "m-e1",
        sender_id: "trainer-elena",
        sender_name: "Elena Rostova",
        sender_avatar: "/images/coach-elena.jpg",
        text: "Hey Jordan! Excited for our Thursday mobility screening. Try Lesson 1 right after waking up tomorrow and note which hip feels tighter in 90/90.",
        time: "Yesterday · 6:12 PM",
        reactions: [{ emoji: "🙏", count: 1, reactedByMe: true }],
      },
      {
        id: "m-e2",
        sender_id: "client-jordan",
        sender_name: "Jordan Ellis",
        sender_avatar: "/images/coach-kenji.jpg",
        text: "Will do! My left hip internal rotation is definitely the tighter side after heavy squats.",
        time: "Yesterday · 6:40 PM",
        reactions: [],
      },
    ],
  },
  {
    id: "conv-kenji",
    participant_id: "trainer-kenji",
    participant_name: "Kenji Sato",
    participant_role: "trainer",
    participant_specialty: "Kettlebell & Conditioning",
    participant_avatar: "/images/coach-kenji.jpg",
    online: false,
    unread_count: 0,
    last_message_time: "Dec 24",
    messages: [
      {
        id: "m-k1",
        sender_id: "client-jordan",
        sender_name: "Jordan Ellis",
        sender_avatar: "/images/coach-kenji.jpg",
        text: "Hey Kenji — thinking about pairing Kettlebell Power Engine with my 4-day strength split. Is a single 20kg bell enough to start?",
        time: "Dec 24 · 2:10 PM",
        reactions: [],
      },
      {
        id: "m-k2",
        sender_id: "trainer-kenji",
        sender_name: "Kenji Sato",
        sender_avatar: "/images/coach-kenji.jpg",
        text: "A 20kg bell is the sweet spot for swings and goblet squats! You'll run 2 conditioning days per week right alongside Marcus's program.",
        time: "Dec 24 · 2:24 PM",
        reactions: [{ emoji: "⚡", count: 1, reactedByMe: true }],
      },
    ],
  },
];

export function getTrainerById(id: string): Profile | undefined {
  return TRAINERS.find((t) => t.id === id);
}

export function getProgramBySlug(slug: string): Program | undefined {
  return PROGRAMS.find((p) => p.slug === slug);
}

export function getProgramById(id: string): Program | undefined {
  return PROGRAMS.find((p) => p.id === id);
}

export function getProgramsByTrainer(trainerId: string): Program[] {
  return PROGRAMS.filter((p) => p.trainer_id === trainerId);
}

export function getBookingById(id: string): Booking | undefined {
  return BOOKINGS.find((b) => b.id === id);
}
