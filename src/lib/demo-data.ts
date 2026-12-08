// Fictional demo data for the visual prototype. Replace with Supabase queries later.
export type Stage = "New" | "Screening" | "Interview" | "Offer" | "Hired" | "Rejected";
export const STAGES: Stage[] = ["New", "Screening", "Interview", "Offer", "Hired", "Rejected"];

export type Company = {
  id: string;
  name: string;
  type: "Agency" | "HR Department";
  plan: "Starter" | "Growth" | "Enterprise";
  status: "Active" | "Trial" | "Suspended";
  users: number;
  createdAt: string;
};

export type Account = {
  id: string;
  name: string;
  email: string;
  role: "Platform Admin" | "Customer Admin" | "Recruiter";
  companyId: string | null;
  lastActive: string;
};

export type Job = {
  id: string;
  companyId: string;
  title: string;
  department: string;
  location: string;
  type: "Full-time" | "Part-time" | "Contract";
  status: "Open" | "On hold" | "Closed" | "Draft";
  openedAt: string;
  hiringManager: string;
};

export type Candidate = {
  id: string;
  companyId: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  headline: string;
  skills: string[];
  experienceYears: number;
  experience: { role: string; company: string; period: string }[];
  cv: { fileName: string; size: string; uploadedAt: string };
  applications: { jobId: string; stage: Stage; appliedAt: string }[];
};

export const CURRENT_COMPANY_ID = "c1";

export const companies: Company[] = [
  { id: "c1", name: "Northwind Talent Partners", type: "Agency", plan: "Growth", status: "Active", users: 8, createdAt: "2025-03-14" },
  { id: "c2", name: "Bluepeak Logistics HR", type: "HR Department", plan: "Enterprise", status: "Active", users: 14, createdAt: "2025-01-22" },
  { id: "c3", name: "Siam Bridge Recruitment", type: "Agency", plan: "Starter", status: "Trial", users: 3, createdAt: "2026-11-02" },
  { id: "c4", name: "Lumen Health Group", type: "HR Department", plan: "Growth", status: "Active", users: 6, createdAt: "2025-08-09" },
  { id: "c5", name: "Copperfield Search", type: "Agency", plan: "Starter", status: "Suspended", users: 2, createdAt: "2025-05-30" },
];

export const accounts: Account[] = [
  { id: "u1", name: "Waraporn Suwansukho", email: "waraporn@recruitflow.io", role: "Platform Admin", companyId: null, lastActive: "Today" },
  { id: "u2", name: "Daniel Okafor", email: "daniel@recruitflow.io", role: "Platform Admin", companyId: null, lastActive: "Yesterday" },
  { id: "u3", name: "Emma Lindqvist", email: "emma@northwindtalent.com", role: "Customer Admin", companyId: "c1", lastActive: "Today" },
  { id: "u4", name: "Raj Patel", email: "raj@northwindtalent.com", role: "Recruiter", companyId: "c1", lastActive: "2 days ago" },
  { id: "u5", name: "Sofia Moreno", email: "s.moreno@bluepeak.com", role: "Customer Admin", companyId: "c2", lastActive: "Today" },
  { id: "u6", name: "Kittipong Chaiyasit", email: "kittipong@siambridge.co.th", role: "Customer Admin", companyId: "c3", lastActive: "3 days ago" },
  { id: "u7", name: "Hannah Becker", email: "hannah.b@lumenhealth.org", role: "Customer Admin", companyId: "c4", lastActive: "Last week" },
  { id: "u8", name: "Marcus Hale", email: "marcus@copperfieldsearch.com", role: "Customer Admin", companyId: "c5", lastActive: "1 month ago" },
];

export const jobs: Job[] = [
  { id: "j1", companyId: "c1", title: "Senior Frontend Engineer", department: "Engineering", location: "Bangkok (Hybrid)", type: "Full-time", status: "Open", openedAt: "2026-11-04", hiringManager: "Emma Lindqvist" },
  { id: "j2", companyId: "c1", title: "Product Designer", department: "Design", location: "Remote", type: "Full-time", status: "Open", openedAt: "2026-11-12", hiringManager: "Raj Patel" },
  { id: "j3", companyId: "c1", title: "Data Analyst", department: "Analytics", location: "Singapore", type: "Contract", status: "Open", openedAt: "2026-10-28", hiringManager: "Emma Lindqvist" },
  { id: "j4", companyId: "c1", title: "Customer Success Manager", department: "Operations", location: "Bangkok", type: "Full-time", status: "On hold", openedAt: "2026-09-18", hiringManager: "Raj Patel" },
  { id: "j5", companyId: "c1", title: "DevOps Engineer", department: "Engineering", location: "Remote", type: "Full-time", status: "Draft", openedAt: "2026-12-01", hiringManager: "Emma Lindqvist" },
  { id: "j6", companyId: "c2", title: "Warehouse Operations Lead", department: "Operations", location: "Chonburi", type: "Full-time", status: "Open", openedAt: "2026-11-20", hiringManager: "Sofia Moreno" },
  { id: "j7", companyId: "c4", title: "Registered Nurse – ICU", department: "Clinical", location: "Chiang Mai", type: "Full-time", status: "Open", openedAt: "2026-10-05", hiringManager: "Hannah Becker" },
  { id: "j8", companyId: "c3", title: "Sales Executive", department: "Sales", location: "Bangkok", type: "Full-time", status: "Closed", openedAt: "2026-08-15", hiringManager: "Kittipong Chaiyasit" },
];

const mk = (
  id: string, name: string, headline: string, location: string, skills: string[], years: number,
  experience: Candidate["experience"], applications: Candidate["applications"], companyId = "c1",
): Candidate => {
  const slug = name.toLowerCase().replace(/[^a-z]+/g, ".");
  return {
    id, companyId, name, headline, location, skills, experienceYears: years, experience, applications,
    email: `${slug}@mail.com`,
    phone: `+66 8${id.length}${id.charCodeAt(1)} 555 ${100 + id.charCodeAt(1)}`,
    linkedin: `https://linkedin.com/in/${slug.replace(/\./g, "-")}`,
    cv: { fileName: `${name.replace(/ /g, "_")}_CV.pdf`, size: "248 KB", uploadedAt: applications[0]?.appliedAt ?? "2026-11-01" },
  };
};

export const candidates: Candidate[] = [
  mk("a1", "Ploy Rattanakul", "Frontend Engineer at Agoda", "Bangkok", ["React", "TypeScript", "GraphQL", "Testing"], 6,
    [{ role: "Frontend Engineer", company: "Agoda", period: "2022 – Present" }, { role: "Web Developer", company: "Wongnai", period: "2019 – 2022" }],
    [{ jobId: "j1", stage: "Interview", appliedAt: "2026-11-10" }]),
  mk("a2", "Liam O'Connor", "Senior UI Engineer", "Dublin (Remote)", ["React", "Next.js", "Design Systems"], 8,
    [{ role: "Senior UI Engineer", company: "Intercom", period: "2020 – Present" }],
    [{ jobId: "j1", stage: "Offer", appliedAt: "2026-11-06" }]),
  mk("a3", "Aiko Tanaka", "Product Designer, B2B SaaS", "Tokyo (Remote)", ["Figma", "UX Research", "Prototyping"], 5,
    [{ role: "Product Designer", company: "Money Forward", period: "2021 – Present" }],
    [{ jobId: "j2", stage: "Screening", appliedAt: "2026-11-18" }]),
  mk("a4", "Nattapong Srisuk", "Data Analyst at SCB", "Bangkok", ["SQL", "Python", "Power BI"], 4,
    [{ role: "Data Analyst", company: "SCB", period: "2022 – Present" }, { role: "BI Intern", company: "True Corp", period: "2021 – 2022" }],
    [{ jobId: "j3", stage: "New", appliedAt: "2026-12-02" }, { jobId: "j1", stage: "Rejected", appliedAt: "2026-11-08" }]),
  mk("a5", "Maya Goldberg", "Customer Success Lead", "Singapore", ["Onboarding", "Salesforce", "Account Management"], 7,
    [{ role: "CS Lead", company: "Grab", period: "2020 – Present" }],
    [{ jobId: "j4", stage: "Hired", appliedAt: "2026-09-25" }]),
  mk("a6", "Arjun Mehta", "Analytics Engineer", "Singapore", ["dbt", "SQL", "Looker", "Python"], 5,
    [{ role: "Analytics Engineer", company: "Shopee", period: "2021 – Present" }],
    [{ jobId: "j3", stage: "Interview", appliedAt: "2026-11-02" }]),
  mk("a7", "Chloe Martin", "UX/UI Designer", "Lyon (Remote)", ["Figma", "Illustration", "Accessibility"], 3,
    [{ role: "UX/UI Designer", company: "BlaBlaCar", period: "2023 – Present" }],
    [{ jobId: "j2", stage: "New", appliedAt: "2026-12-04" }]),
  mk("a8", "Thanawat Boonmee", "React Developer", "Chiang Mai", ["React", "Redux", "Node.js"], 3,
    [{ role: "React Developer", company: "LINE MAN", period: "2023 – Present" }],
    [{ jobId: "j1", stage: "Screening", appliedAt: "2026-11-22" }]),
  mk("a9", "Grace Adeyemi", "Senior Product Designer", "London (Remote)", ["Figma", "Design Systems", "Workshops"], 9,
    [{ role: "Senior Product Designer", company: "Monzo", period: "2019 – Present" }],
    [{ jobId: "j2", stage: "Interview", appliedAt: "2026-11-15" }]),
  mk("a10", "Kenji Watanabe", "Data Scientist", "Osaka (Remote)", ["Python", "Machine Learning", "Statistics"], 6,
    [{ role: "Data Scientist", company: "Rakuten", period: "2020 – Present" }],
    [{ jobId: "j3", stage: "Rejected", appliedAt: "2026-10-30" }]),
  mk("a11", "Sarah Kim", "Frontend Developer", "Seoul (Remote)", ["Vue", "TypeScript", "CSS"], 4,
    [{ role: "Frontend Developer", company: "Kakao", period: "2022 – Present" }],
    [{ jobId: "j1", stage: "New", appliedAt: "2026-12-05" }]),
  mk("a12", "Pim Chantarasombat", "Account Manager", "Bangkok", ["CRM", "Negotiation", "Thai/English"], 5,
    [{ role: "Account Manager", company: "Lazada", period: "2021 – Present" }],
    [{ jobId: "j4", stage: "Screening", appliedAt: "2026-10-01" }]),
];

export const jobById = (id: string) => jobs.find((j) => j.id === id);
export const companyById = (id: string | null) => companies.find((c) => c.id === id);
export const initials = (name: string) => name.split(" ").map((p) => p[0] ?? "").slice(0, 2).join("").toUpperCase();
