import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@sanity/client";
import { config } from "dotenv";
import { assertDataset, assertProjectId } from "../../../scripts/lib/environments.mjs";

const starts = [13, 26, 37, 56, 65, 80, 92, 108, 134, 137];
const text = (block) => (block?.children ?? []).map((span) => span.text ?? "").join("");
const trimBlocks = (blocks) => blocks.filter((block) => text(block).trim());

export function partitionPrivacy(blocks) {
  assert.equal(blocks?.length, 140, "Expected the original unfiltered 140-block privacy document");
  for (const spacer of [2, 12, 139]) {
    assert.equal(text(blocks[spacer]).trim(), "", `Source spacer ${spacer} is not blank`);
  }
  const heroSubcopy = text(blocks[1]).trim();
  const intro = trimBlocks(blocks.slice(3, 12));
  const sections = starts.map((start, i) => {
    const heading = text(blocks[start]).trim();
    const body = trimBlocks(blocks.slice(start + 1, starts[i + 1] ?? 139));
    assert.ok(heading && body.length, `Empty original section starting at ${start}`);
    return { heading, body };
  });
  assert.ok(heroSubcopy && intro.length && sections.length === 10);
  const before = trimBlocks(blocks.slice(1)).map((block) => text(block).trim());
  const after = [heroSubcopy, ...intro.map((block) => text(block).trim()),
    ...sections.flatMap(({ heading, body }) => [heading, ...body.map((block) => text(block).trim())])];
  assert.deepEqual(after, before, "A non-whitespace source block was lost or moved");
  return { heroSubcopy, intro, sections, preservedBlocks: after.length };
}

function privacyReplacement(source, settings) {
  assert.ok(source.title && source.titleEs, "Review source page titles before migration");
  const en = partitionPrivacy(source.body);
  const es = partitionPrivacy(source.bodyEs);
  return {
    document: {
      _id: "utility-privacy",
      _type: "utilityPage",
      slug: { _type: "slug", current: "privacy" },
      title: source.title, titleEs: source.titleEs,
      navigationLabel: settings?.footerPrivacy || source.title,
      navigationLabelEs: settings?.footerPrivacyEs || source.titleEs,
      heroSubcopy: en.heroSubcopy, heroSubcopyEs: es.heroSubcopy,
      intro: en.intro, introEs: es.intro,
      sections: en.sections.map(({ heading, body }, i) => ({
        _key: `privacy-${i + 1}`, _type: "utilitySection", heading, body,
        headingEs: es.sections[i].heading, bodyEs: es.sections[i].body,
      })),
    },
    counts: { English: { sections: en.sections.length, preservedBlocks: en.preservedBlocks },
      Spanish: { sections: es.sections.length, preservedBlocks: es.preservedBlocks } },
  };
}

function splashReplacement(splash, guideIds) {
  assert.ok(splash.heroHeadline, "Splash must have a source headline");
  const join = (...pieces) => pieces.filter((piece) => piece?.trim()).map((piece) => piece.trim()).join(" ");
  const headline = join(splash.heroHeadline, splash.heroHeadlineAccent);
  const headlineEs = splash.heroHeadlineEs || splash.heroHeadlineAccentEs
    ? join(splash.heroHeadlineEs || splash.heroHeadline, splash.heroHeadlineAccentEs || splash.heroHeadlineAccent) : undefined;
  const featuredGuides = splash.featuredResources ?? [];
  assert.ok(featuredGuides.every(({ _ref }) => guideIds.has(_ref)), "Missing featured guide reference");
  return {
    _id: "homePage", _type: "homePage",
    heroSlides: [{ _key: "splash-hero", _type: "heroSlide", headline, headlineEs,
      subcopy: splash.heroSubcopy, subcopyEs: splash.heroSubcopyEs,
      image: splash.heroImage && { ...splash.heroImage, caption: splash.heroImageCaption, captionEs: splash.heroImageCaptionEs } }],
    headlineStatement: splash.aboutStatement, headlineStatementEs: splash.aboutStatementEs,
    headlineSupport: splash.aboutSupport, headlineSupportEs: splash.aboutSupportEs,
    resourcesHeading: splash.resourcesHeadline, resourcesHeadingEs: splash.resourcesHeadlineEs,
    resourcesIntro: splash.resourcesSubcopy, resourcesIntroEs: splash.resourcesSubcopyEs, featuredGuides,
    signupSubcopy: splash.getInvolvedCopy, signupSubcopyEs: splash.getInvolvedCopyEs,
  };
}

async function main() {
  config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
  const projectId = assertProjectId(process.env.SANITY_STUDIO_PROJECT_ID);
  const dataset = assertDataset(process.env.SANITY_STUDIO_DATASET);
  const client = createClient({ projectId, dataset, apiVersion: "2024-01-01", useCdn: false, perspective: "published" });
  const timestamp = new Date().toISOString().replaceAll(":", "-");
  const dir = await mkdtemp(join(tmpdir(), `rebuild-v2-${dataset}-${timestamp}-`));
  const types = [
    "siteSettings", "homePage", "resourcesPage", "membershipHubPage", "getInvolvedPage",
    "newsroomPage", "utilityPage", "partner", "newsArticle", "resourceGuide", "resourceVideo",
    "aboutPage", "newsPage", "contactPage", "caseStudiesPage", "memberPortalPage", "splashPage", "privacyPage",
  ];
  const source = await client.fetch(`*[_type in $types] | order(_id asc)`, { types });
  const save = (name, value) => writeFile(join(dir, `${name}.json`), JSON.stringify(value, null, 2) + "\n", { mode: 0o600, flag: "wx" });
  await save("snapshot", { timestamp, dataset, source });
  const get = (id) => source.find((doc) => doc._id === id);
  try {
    const splash = get("splashPage");
    const privacy = privacyReplacement(get("privacyPage"), get("siteSettings"));
    const home = splashReplacement(splash, new Set(source.filter((doc) => doc._type === "resourceGuide").map((doc) => doc._id)));
    const resources = get("resourcesPage");
    assert.equal(resources?._type, "resourcesPage", "Review the resourcesPage singleton ID mapping");
    const retired = new Set(["splashPage", "privacyPage", "aboutPage", "newsPage", "contactPage", "caseStudiesPage", "memberPortalPage"]);
    const report = {
      timestamp, dataset, privacy: privacy.counts,
      mappings: { splashPage: "homePage", privacyPage: "utility-privacy", resourcesPage: "resourcesPage (unchanged)" },
      homeFeaturedGuideCount: home.featuredGuides.length,
      proposedAdds: [home._id, privacy.document._id].filter((id) => !get(id)),
      existingTargets: [home._id, privacy.document._id].filter((id) => get(id)),
      deletionCandidatesAfterCutover: source.filter((doc) => retired.has(doc._type) || (doc._type === "resourcesPage" && doc._id !== "resourcesPage")).map((doc) => doc._id),
      deferred: [
        "Complete dataset export including assets and drafts before any write.",
        "Approve Privacy Contact Us, metadata, and remaining new content.",
        "Review unmapped splash fields against the snapshot, including Why Join, founding CTA, resources left copy and signup fine print.",
        "Verify final URLs and campaign IDs against approved destinations.",
        "Approve rollback procedure and do not overwrite existing targets.",
      ],
      productionWrites: 0,
    };
    await save("proposed-documents", [home, privacy.document]);
    await save("dry-run", report);
    console.log(`Dry run: ${JSON.stringify(privacy.counts)}, ${home.featuredGuides.length} featured guide references, no writes. Private report: ${dir}`);
  } catch (error) {
    console.error(`Dry run blocked. Private snapshot: ${dir}`);
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    // Do not print assertion diffs: they may contain source document text.
    console.error(error instanceof assert.AssertionError ? error.message.split("\n")[0] : error.name);
    process.exitCode = 1;
  });
}
