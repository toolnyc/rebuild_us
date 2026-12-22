import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";

// schemaTypes import each other without extensions; resolve them to .ts for Node's type stripping.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (error.code === "ERR_MODULE_NOT_FOUND" && specifier.startsWith(".") && !/\.\w+$/.test(specifier)) {
        const candidate = new URL(specifier + ".ts", context.parentURL);
        if (existsSync(candidate)) return nextResolve(candidate.href, context);
      }
      throw error;
    }
  },
});

const { siteSettings } = await import("../../schemaTypes/siteSettings.ts");
const { contentGroups, headingPair, textPair } = await import("../../schemaTypes/shared.ts");

// Existing Settings fields plus the mobile menu's Close labels and Rebuild Us Fund footer links (94 fields).
const EXPECTED_FIELD_NAMES = [
  "showAnnouncement", "announcementText", "announcementCtaLabel", "announcementDestination", "getInvolvedFormSrc",
  "instagramUrl", "facebookUrl", "youtubeUrl", "donateCampaignId", "rebuildUsCampaignId", "xUrl", "currentlyWatching",
  "footerLegalDisclosure", "footerLegalDisclosureEs", "defaultSignupHeading", "defaultSignupHeadingEs",
  "defaultSignupSubcopy", "defaultSignupSubcopyEs", "navResources", "navMenu", "navMenuEs", "navClose", "navCloseEs", "navLabel", "navLabelEs",
  "navGetHelp", "navGetHelpEs", "navMembershipHub", "navMembershipHubEs", "navGetInvolved", "navGetInvolvedEs",
  "navMembership", "navMembershipEs", "navVolunteer", "navVolunteerEs", "navDonate", "navDonateEs", "navNewsroom",
  "navNewsroomEs", "navRebuildUs", "navRebuildUsEs", "footerAssociation", "footerAssociationEs", "footerRebuildUs",
  "footerRebuildUsEs", "footerRebuildUsHome", "footerRebuildUsHomeEs", "footerFundPrivacy", "footerFundPrivacyEs",
  "footerFundDonor", "footerFundDonorEs", "footerCopyright", "footerGetInvolved",
  "footerGetInvolvedEs", "paginationPrevious", "paginationPreviousEs", "paginationNext", "paginationNextEs",
  "paginationLabel", "paginationLabelEs", "shareLabel", "shareLabelEs", "shareCopy", "shareCopyEs", "shareCopied",
  "shareCopiedEs", "shareFailed", "shareFailedEs", "archiveLabel", "archiveLabelEs", "signupFormLabel",
  "signupFormLabelEs", "watchingLabel", "watchingLabelEs", "carouselPrevious", "carouselPreviousEs", "carouselNext",
  "carouselNextEs", "englishLanguageLabel", "spanishLanguageLabel", "announcementTextEs", "announcementCtaLabelEs",
  "navResourcesEs", "footerPrivacyEs", "footerCopyrightEs", "backHomeEs", "videoPlayEs", "downloadLabelEs",
  "guidesEmptyEs", "guidesDisasterTipsheetsEs", "guidesSurvivorsEs", "guidesFemaEs", "guidesInsuranceEs", "followAlongEs",
];

const groupNames = (field) => [field.group ?? []].flat();

test("siteSettings keeps the same field names as before the reorganization", () => {
  const names = siteSettings.fields.map((field) => field.name);
  assert.equal(new Set(names).size, names.length, "duplicate field names");
  assert.deepEqual([...names].sort(), [...EXPECTED_FIELD_NAMES].sort());
});

test("siteSettings defines eight tabs with Announcement as the default", () => {
  assert.deepEqual(
    siteSettings.groups.map((group) => group.name),
    ["announcement", "watching", "navigation", "footer", "forms", "social", "ui", "es"],
  );
  assert.equal(siteSettings.groups.find((group) => group.default)?.name, "announcement");
});

test("mobile menu Close labels belong to Navigation and Español", () => {
  const fields = Object.fromEntries(siteSettings.fields.map((field) => [field.name, field]));
  assert.deepEqual(groupNames(fields.navClose), ["navigation"]);
  assert.deepEqual(groupNames(fields.navCloseEs), ["navigation", "es"]);
});

test("every siteSettings field belongs to at least one existing group", () => {
  const known = new Set(siteSettings.groups.map((group) => group.name));
  for (const field of siteSettings.fields) {
    const groups = groupNames(field);
    assert.ok(groups.length > 0, `${field.name} has no group`);
    for (const group of groups) assert.ok(known.has(group), `${field.name} uses unknown group ${group}`);
  }
});

test("every field ending in Es is in the es tab and in a topical tab", () => {
  for (const field of siteSettings.fields.filter(({ name }) => name.endsWith("Es"))) {
    const groups = groupNames(field);
    assert.ok(groups.includes("es"), `${field.name} is missing the es group`);
    assert.ok(groups.some((group) => group !== "es"), `${field.name} has no topical group`);
  }
});

test("fieldsets referenced by fields exist on siteSettings", () => {
  const known = new Set(siteSettings.fieldsets.map((set) => set.name));
  for (const field of siteSettings.fields) {
    if (field.fieldset) assert.ok(known.has(field.fieldset), `${field.name} uses unknown fieldset ${field.fieldset}`);
  }
});

test("announcement destination and campaign fields carry guidance text", () => {
  const byName = Object.fromEntries(siteSettings.fields.map((field) => [field.name, field]));
  for (const name of ["announcementDestination", "getInvolvedFormSrc", "donateCampaignId", "rebuildUsCampaignId"]) {
    assert.ok(byName[name].description?.trim(), `${name} needs a description`);
  }
});

test("each Spanish twin immediately follows its English field in the same topical tab", () => {
  const fields = siteSettings.fields;
  for (const [index, field] of fields.entries()) {
    if (field.name.endsWith("Es")) continue;
    const twin = fields.find(({ name }) => name === `${field.name}Es`);
    if (!twin) continue;
    assert.equal(fields[index + 1], twin, `${field.name} and its twin must be adjacent`);
    assert.deepEqual(groupNames(twin), [...groupNames(field), "es"]);
    assert.equal(twin.fieldset, field.fieldset);
  }
});

test("all five fieldsets start expanded and can collapse", () => {
  assert.deepEqual(siteSettings.fieldsets.map(({ title }) => title),
    ["Language switch", "Pagination", "Share", "Carousel", "Guide sections"]);
  for (const fieldset of siteSettings.fieldsets) {
    assert.deepEqual(fieldset.options, { collapsible: true, collapsed: false });
  }
});

test("shared pairs and the watching object keep their original Content and Español behavior", () => {
  for (const pair of [textPair("example", "Example"), headingPair("example", "Example")]) {
    assert.equal(pair[0].group, undefined);
    assert.equal(pair[1].group, "es");
  }
  const watching = siteSettings.fields.find(({ name }) => name === "currentlyWatching").of[0];
  assert.deepEqual(watching.groups, contentGroups);
  assert.equal(watching.fields.find(({ name }) => name === "textEs").group, "es");
});
