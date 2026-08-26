export const INITIAL_TEAM = [
  {
    id: "user-boss",
    name: "Tactical",
    role: "Super User",
    assignedModule: "System Administration",
    email: "tarunnigam4696@gmail.com",
    password: "boss123",
    team: "Management",
    teamId: "management",
    photo: "/profile-sir.png",
    rating: 5.0,
    badges: ["👑 Super Admin"],
    workspaceAccess: "full"
  },
  {
    id: "user-pm",
    name: "Utsav Kishore Ojha",
    role: "Team Leader",
    assignedModule: "Team Lead & Project Architect",
    email: "utsav.ojha@tnai.os",
    password: "Utsav@TN2026#Lead",
    team: "Lead SEO Core",
    teamId: "lead-seo-core",
    photo: "/profile-pic.png",
    rating: 5.0,
    badges: ["🏆 Team Leader", "💡 Strategy Visionary"],
    workspaceAccess: "full"
  },
  {
    id: "user-koustav",
    name: "Koustav Ray",
    role: "Team Leader",
    assignedModule: "Team Lead & CRM Architecture",
    email: "koustav.ray@tnai.os",
    password: "Koustav@TN2026#CRM",
    team: "Team CRM",
    teamId: "team-crm",
    teamId: "team-crm",
    photo: "/profile-koustav.jpeg",
    rating: 4.9,
    badges: ["🏆 Team Leader", "💡 CRM Architect"],
    workspaceAccess: "full"
  },
  {
    id: "user-daksh",
    name: "Daksh Singh",
    role: "Backend Engineer",
    assignedModule: "Flask REST API & Python Crawler",
    email: "daksh.singh@tnai.os",
    password: "Daksh@TN2026#Backend",
    team: "Lead SEO Core",
    teamId: "lead-seo-core",
    photo: "/profile-daksh.jpeg",
    rating: 4.9,
    badges: ["🔥 Fast Finisher", "💡 Problem Solver"],
    workspaceAccess: "member"
  },
  {
    id: "user-suman",
    name: "Suman Kumari",
    role: "MERN Stack Developer",
    assignedModule: "Full Stack Integration & Database",
    email: "suman.kumari@tnai.os",
    password: "Suman@TN2026#FullStack",
    team: "Lead SEO Core",
    teamId: "lead-seo-core",
    photo: "/profile-suman.jpeg",
    rating: 4.8,
    badges: ["🏆 Top Performer", "⭐ Rising Star"],
    workspaceAccess: "member"
  },
  {
    id: "user-muskan",
    name: "Muskan Kushwaha",
    role: "Frontend Developer",
    assignedModule: "React.js & Tailwind Dashboard UI",
    email: "muskan.kushwaha@tnai.os",
    password: "Muskan@TN2026#ReactUI",
    team: "Lead SEO Core",
    teamId: "lead-seo-core",
    photo: "/profile-muskan.png",
    rating: 4.7,
    badges: ["💡 Problem Solver"],
    workspaceAccess: "member"
  },
  {
    id: "user-nandani",
    name: "Nandani Seth",
    role: "Frontend Developer",
    assignedModule: "UI Components & SEO Telemetry",
    email: "nandani.seth@tnai.os",
    password: "Nandani@TN2026#SeoCharts",
    team: "Lead SEO Core",
    teamId: "lead-seo-core",
    photo: "/profile-nandani.png",
    rating: 4.8,
    badges: ["⭐ Rising Star"],
    workspaceAccess: "member"
  },
  {
    id: "user-crm-1",
    name: "Prem Kumar",
    role: "Backend Developer",
    assignedModule: "CRM Dashboard",
    email: "prem.kumar@tnai.os",
    password: "password123",
    team: "Team CRM",
    teamId: "team-crm",
    photo: "/profile-prem.jpeg",
    rating: 4.8,
    badges: ["⭐ Rising Star"],
    workspaceAccess: "member"
  },
  {
    id: "user-crm-2",
    name: "Akash Yadav",
    role: "Backend Engineer",
    assignedModule: "CRM API",
    email: "akash.yadav@tnai.os",
    password: "password123",
    team: "Team CRM",
    teamId: "team-crm",
    photo: "/profile-akash.jpeg",
    rating: 4.6,
    badges: ["💡 Problem Solver"],
    workspaceAccess: "member"
  },
  {
    id: "user-crm-3",
    name: "Mansi Swami",
    role: "QA Engineer",
    assignedModule: "CRM Automation",
    email: "mansi.swami@tnai.os",
    password: "password123",
    team: "Team CRM",
    teamId: "team-crm",
    photo: "/profile-mansi.jpeg",
    rating: 4.9,
    badges: ["🔍 Bug Hunter"],
    workspaceAccess: "member"
  },
  {
    id: "user-crm-4",
    name: "Sana Sayyed",
    role: "Data Analyst",
    assignedModule: "CRM Analytics",
    email: "sana.sayyed@tnai.os",
    password: "password123",
    team: "Team CRM",
    teamId: "team-crm",
    photo: "/profile-sana.jpeg",
    rating: 4.7,
    badges: ["📊 Data Wizard"],
    workspaceAccess: "member"
  }
];

// Team layer — source of truth for team names + managers (seeded into the
// `teams` collection; member docs reference it via teamId).
export const TEAMS = [
  {
    id: "management",
    name: "Management",
    description: "Platform administration & global oversight",
    managerEmail: "boss@company.com"
  },
  {
    id: "lead-seo-core",
    name: "Lead SEO Core",
    description: "Core AI SEO platform — architecture, full stack, frontend & telemetry",
    managerEmail: "utsav.ojha@tnai.os"
  },
  {
    id: "team-crm",
    name: "Team CRM",
    description: "CRM module — backend, QA & analytics",
    managerEmail: "koustav.ray@tnai.os"
  }
];

export const INITIAL_TASKS = [
  {
    id: "TASK-101",
    title: "Optimize Flask REST API & Playwright Scraper Pipeline",
    description: "Refactor Python Playwright headless DOM parsing API to capture Core Web Vitals under 1.4 seconds per target URL.",
    priority: "Urgent",
    assignedDate: "2026-07-20",
    deadline: "2026-07-26",
    assignedTo: "user-daksh",
    assignedBy: "Utsav Kishore Ojha",
    status: "Under Review",
    module: "Flask REST API & Python Crawler",
    submissionNotes: "Optimized Playwright script & PostgreSQL connection pooling. API endpoint response time reduced by 40%.",
    files: [
      { name: "backend_benchmark_results.json", url: "#", size: "1.2 MB" },
      { name: "flask_api_telemetry.log", url: "#", size: "450 KB" }
    ],
    blockers: null,
    rating: null,
    managerFeedback: null,
    updatedAt: "2026-07-24T14:30:00Z"
  },
  {
    id: "TASK-102",
    title: "MERN Stack PostgreSQL & Node Integration Engine",
    description: "Build stateful multi-tenant API gateway connecting React frontend components to normalized database tables.",
    priority: "High",
    assignedDate: "2026-07-21",
    deadline: "2026-07-27",
    assignedTo: "user-suman",
    assignedBy: "Utsav Kishore Ojha",
    status: "Completed",
    module: "Full Stack Integration & Database",
    submissionNotes: "MERN stack database sync verified. Configured JWT authentication and rate limiting middleware.",
    files: [{ name: "mern_architecture_schema.pdf", url: "#", size: "2.4 MB" }],
    blockers: null,
    rating: 5,
    managerFeedback: "Excellent architectural design! The JWT security layer is rock solid.",
    badgeAwarded: "🏆 Top Performer",
    updatedAt: "2026-07-23T11:15:00Z"
  },
  {
    id: "TASK-103",
    title: "React.js Glassmorphism Component Suite",
    description: "Design responsive React components with custom CSS glassmorphism effects, dark palette tokens, and hover micro-animations.",
    priority: "High",
    assignedDate: "2026-07-22",
    deadline: "2026-07-28",
    assignedTo: "user-muskan",
    assignedBy: "Utsav Kishore Ojha",
    status: "In Progress",
    module: "React.js & Tailwind Dashboard UI",
    submissionNotes: "Implemented Tailwind CSS v4 styling rules and glassmorphic card layouts across all viewport sizes.",
    files: [],
    blockers: null,
    rating: null,
    managerFeedback: null,
    updatedAt: "2026-07-25T09:10:00Z"
  },
  {
    id: "TASK-104",
    title: "Frontend Telemetry Charts & Recharts Integration",
    description: "Build interactive Recharts widgets for task completion trends, SERP volatility, and member performance radar.",
    priority: "Medium",
    assignedDate: "2026-07-23",
    deadline: "2026-07-29",
    assignedTo: "user-nandani",
    assignedBy: "Utsav Kishore Ojha",
    status: "In Progress",
    module: "UI Components & SEO Telemetry",
    submissionNotes: "Configured responsive chart containers and tooltip overlays for real-time data visualizers.",
    files: [],
    blockers: null,
    rating: null,
    managerFeedback: null,
    updatedAt: "2026-07-25T10:45:00Z"
  }
];

export const INITIAL_ACTIVITIES = [
  {
    id: "act-1",
    timestamp: "2026-07-25 11:30 AM",
    user: "Suman Kumari",
    avatar: "/profile-suman.jpeg",
    action: "Task Completed",
    details: "Completed 'MERN Stack PostgreSQL Integration' with a 5-star rating!",
    taskId: "TASK-102",
    type: "success"
  },
  {
    id: "act-2",
    timestamp: "2026-07-25 10:15 AM",
    user: "Utsav Kishore Ojha",
    avatar: "/profile-pic.png",
    action: "Task Reviewed",
    details: "Reviewed TASK-102 and awarded 🏆 Top Performer badge to Suman Kumari.",
    taskId: "TASK-102",
    type: "badge"
  },
  {
    id: "act-3",
    timestamp: "2026-07-24 02:30 PM",
    user: "Daksh Singh",
    avatar: "/profile-daksh.jpeg",
    action: "Task Submitted",
    details: "Submitted TASK-101 for review: 'Optimize Flask REST API & Playwright Scraper Pipeline'",
    taskId: "TASK-101",
    type: "info"
  },
  {
    id: "act-4",
    timestamp: "2026-07-24 09:00 AM",
    user: "Utsav Kishore Ojha",
    avatar: "/profile-pic.png",
    action: "New Task Assigned",
    details: "Assigned 'Frontend Telemetry Charts' to Nandani Seth",
    taskId: "TASK-104",
    type: "task"
  }
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: "notif-1",
    title: "Task Submitted for Review",
    message: "Daksh Singh submitted TASK-101 (Flask REST API) for team leader review.",
    time: "2 hours ago",
    read: false,
    type: "review",
    targetRole: "Project Manager"
  },
  {
    id: "notif-2",
    title: "Task Approved & 5★ Rated",
    message: "Utsav Kishore Ojha approved your TASK-102 submission and gave 5 Stars + 🏆 Top Performer badge!",
    time: "4 hours ago",
    read: false,
    type: "success",
    targetUser: "user-suman"
  }
];

export const MODULE_LIST = [
  "Team Lead & Project Architect",
  "Flask REST API & Python Crawler",
  "Full Stack Integration & Database",
  "React.js & Tailwind Dashboard UI",
  "UI Components & SEO Telemetry"
];

export const RATING_DESCRIPTIONS = {
  5: "★★★★★ Excellent — Masterclass execution with zero defects",
  4: "★★★★☆ Good — High quality work delivered with speed",
  3: "★★★☆☆ Average — Satisfies primary criteria, minor polishes needed",
  2: "★★☆☆☆ Needs Improvement — Lacks required depth or test coverage",
  1: "★☆☆☆☆ Poor — Fails core specifications, rework required"
};
