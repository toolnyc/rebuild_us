import { createClient } from "@sanity/client";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const dataset = process.env.SANITY_STUDIO_DATASET ?? process.env.SANITY_DATASET;
if (!dataset?.trim() || dataset.trim() === "production") {
  console.error("Set SANITY_STUDIO_DATASET to an explicit non-production dataset before seeding.");
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
// Token lives in apps/web/.env; project/dataset in apps/studio/.env.
config({ path: resolve(here, "../.env") });
config({ path: resolve(here, "../../web/.env") });

const projectId =
  process.env.SANITY_STUDIO_PROJECT_ID ?? process.env.SANITY_PROJECT_ID;
const token = process.env.SANITY_API_TOKEN;

if (!projectId || !token) {
  console.error(
    "Missing SANITY project id or SANITY_API_TOKEN (write token) in env.",
  );
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token,
  useCdn: false,
});

const block = (text, marks = []) => ({
  _type: "block",
  _key: `b${Math.random().toString(36).slice(2, 8)}`,
  style: "normal",
  markDefs: [],
  children: [{ _type: "span", _key: "s0", text, marks }],
});

const siteSettings = {
  _id: "siteSettings",
  _type: "siteSettings",
  getInvolvedFormSrc: "https://act.rebuild.us/web/embed",
};

// Four locked sections in canonical order.
const resourceGuides = [
  // disaster-tipsheets
  ["guide-wildfire",    "Before, During, and After a Wildfire",    "disaster-tipsheets", 1],
  ["guide-hurricane",   "Before, During, and After a Hurricane",   "disaster-tipsheets", 2],
  ["guide-flood",       "Before, During, and After a Flood",       "disaster-tipsheets", 3],

  // survivors-communities
  ["guide-mental-health", "Disaster Mental Health Guide",          "survivors-communities", 1],
  ["guide-evacuation",    "Evacuation Guide",                      "survivors-communities", 2],
  ["guide-key-documents", "Guide to Protecting Key Documents",     "survivors-communities", 3],

  // fema-government
  ["guide-federal-system", "Understanding the Federal Disaster Recovery System", "fema-government", 1],
  ["guide-sba",            "Small Business Administration (SBA) Loans",          "fema-government", 2],
  ["guide-fema",           "Federal Emergency Management Agency (FEMA) Assistance", "fema-government", 3],
  ["guide-other-relief",   "Other Government Disaster Relief Programs",          "fema-government", 4],

  // insurance
  ["guide-ale",            "Guide to Assisted Living Expense (ALE) Coverage",   "insurance", 1],
  ["guide-insurance-dispute", "How to Self-Advocate During an Insurance Dispute", "insurance", 2],
].map(([_id, title, section, order]) => ({
  _id,
  _type: "resourceGuide",
  title,
  section,
  order,
}));

const resourceVideos = [
  [
    "video-insurance-dispute",
    "How to Self-Advocate During an Insurance Dispute",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    1,
  ],
  [
    "video-fema-appeal",
    "How to Appeal a FEMA Denial",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    2,
  ],
  [
    "video-document-damage",
    "How to Document Damage for a Claim",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    3,
  ],
].map(([_id, title, youtubeUrl, order]) => ({
  _id,
  _type: "resourceVideo",
  title,
  youtubeUrl,
  order,
}));

const resourcesPage = {
  _id: "resourcesPage",
  _type: "resourcesPage",
  title: "Resources",
  visible: true,
  heroHeadline: "Resources",
  heroSubcopy:
    "We know that facing a disaster — or even preparing for one — can feel overwhelming. Rebuild is here to help.",
  writtenGuidesHeading: "Written Guides",
  writtenGuidesSubcopy:
    "Our guides provide practical, step-by-step information to help you prepare and respond.",
  videoLibraryHeading: "Video Library",
  newsletterCopy:
    "Follow along for the latest news, events, and member benefits",
  newsletterFinePrint:
    "We'll only reach out when it matters: new resources, upcoming trainings, and disaster alerts for your area.",
};

const stub = (id, title, visible = false) => ({
  _id: id,
  _type: id,
  title,
  visible,
});

const docs = [
  siteSettings,
  ...resourceGuides,
  ...resourceVideos,
  resourcesPage,
  {
    ...stub("privacyPage", "Privacy Policy", true),
    body: [block("Privacy policy coming soon.")],
  },
  stub("aboutPage", "About"),
  stub("newsPage", "News"),
  stub("contactPage", "Contact"),
  stub("caseStudiesPage", "Case Studies"),
  stub("memberPortalPage", "Member Portal"),
];

const run = async () => {
  const tx = client.transaction();
  for (const doc of docs) tx.createOrReplace(doc);
  await tx.commit();
  console.log(`Seeded ${docs.length} documents into ${projectId}/${dataset}.`);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
