import { defineField, defineType } from "sanity";
import { bodyPair, contentGroups, headingPair, sectionObject, textPair } from "./shared";

// Page-level signup overrides; blank values fall back to siteSettings defaults.
const signupOverrides = () => [
  ...textPair("signupHeading", "Signup heading"),
  ...textPair("signupSubcopy", "Signup subcopy", "text"),
];

const seoField = () => defineField({ name: "seo", title: "SEO", type: "seo", validation: (r) => r.required() });

const bottomImageField = () =>
  defineField({ name: "bottomImage", title: "Bottom image", type: "editorialImage" });

const topImageField = () =>
  defineField({ name: "topImage", title: "Top image", type: "editorialImage" });

const midImageField = () =>
  defineField({ name: "midImage", title: "Middle image", type: "editorialImage" });

const refList = (name: string, title: string, to: string) =>
  defineField({
    name,
    title,
    type: "array",
    of: [{ type: "reference", to: [{ type: to }] }],
  });

export const homePage = defineType({
  name: "homePage",
  title: "Home",
  type: "document",
  groups: contentGroups,
  fields: [
    defineField({
      name: "heroSlides",
      title: "Hero slides",
      type: "array",
      of: [{ type: "heroSlide" }],
      validation: (r) => r.required().min(1),
    }),
    ...headingPair("headlineStatement", "Headline statement", true),
    ...textPair("headlineSupport", "Headline support", "text", true),
    sectionObject("photoCardsSection", "Photo cards section", [
      ...textPair("heading", "Heading", "string", true),
      ...textPair("intro", "Intro", "text"),
      defineField({
        name: "cards",
        title: "Cards",
        type: "array",
        of: [{ type: "photoCard" }],
        validation: (r) => r.length(3),
      }),
    ]),
    midImageField(),
    ...textPair("fundraisingHeading", "Fundraising heading", "string", true),
    ...textPair("fundraisingIntro", "Fundraising intro", "text", true),
    refList("featuredCampaigns", "Featured campaigns", "campaign"),
    ...textPair("resourcesHeading", "Resources heading", "string", true),
    ...bodyPair("resourcesIntro", "Resources intro"),
    refList("featuredGuides", "Featured guides", "resourceGuide"),
    sectionObject("surfaceCardsSection", "Surface cards section", [
      ...textPair("heading", "Heading", "string", true),
      ...textPair("intro", "Intro", "text"),
      defineField({
        name: "cards",
        title: "Cards",
        type: "array",
        of: [{ type: "surfaceCard" }],
        validation: (r) => r.length(3),
      }),
    ]),
    ...signupOverrides(),
    seoField(),
  ],
  preview: { prepare: () => ({ title: "Home" }) },
});

export const networkPage = defineType({
  name: "networkPage",
  title: "Network",
  type: "document",
  groups: contentGroups,
  fields: [
    topImageField(),
    midImageField(),
    bottomImageField(),
    ...textPair("taglineMarquee", "Tagline marquee"),
    defineField({ name: "missionLockup", title: "Mission lockup", type: "lockup48" }),
    defineField({
      name: "stats",
      title: "Stats",
      type: "array",
      of: [{ type: "statItem" }],
      validation: (r) => r.length(3),
    }),
    defineField({ name: "headlineSection", title: "Headline", type: "headlineSection" }),
    defineField({
      name: "partnersIntroLockup",
      title: "Partners intro lockup",
      type: "lockup48",
    }),
    defineField({ name: "joinLockup", title: "Join lockup", type: "lockup48" }),
    ...signupOverrides(),
    seoField(),
  ],
  preview: { prepare: () => ({ title: "Network" }) },
});

export const membershipHubPage = defineType({
  name: "membershipHubPage",
  title: "Membership Hub",
  type: "document",
  groups: contentGroups,
  fields: [
    ...textPair("heroHeadline", "Hero headline", "string", true),
    ...textPair("heroSubcopy", "Hero subcopy", "text", true),
    ...textPair("taglineMarquee", "Tagline marquee", "string", true),
    ...textPair("cardsHeading", "Cards heading", "string", true),
    defineField({
      name: "hubCards",
      title: "Hub cards",
      description: "External links only; cards never open a popup.",
      type: "array",
      of: [
        {
          type: "object",
          name: "hubCard",
          groups: contentGroups,
          fields: [
            defineField({ name: "icon", title: "Icon", type: "image" }),
            ...textPair("title", "Title", "string", true),
            defineField({
              name: "url",
              title: "URL",
              type: "url",
              validation: (r) => r.required(),
            }),
            defineField({
              name: "urlEs",
              title: "URL (Español)",
              type: "url",
              group: "es",
            }),
          ],
          preview: { select: { title: "title" } },
        },
      ],
      validation: (r) => r.required().length(3),
    }),
    bottomImageField(),
    ...signupOverrides(),
    seoField(),
  ],
  preview: { prepare: () => ({ title: "Membership Hub" }) },
});

// Each jump card must link to its matching section anchor, in order.
const JUMP_ANCHORS = ["#membership", "#volunteer", "#chapters", "#donate"];

export const getInvolvedPage = defineType({
  name: "getInvolvedPage",
  title: "Get Involved",
  type: "document",
  groups: contentGroups,
  fields: [
    topImageField(),
    ...textPair("taglineMarquee", "Tagline marquee", "string", true),
    ...textPair("heroHeadline", "Hero headline", "string", true),
    ...textPair("heroSubcopy", "Hero subcopy", "text", true),
    sectionObject("jumpCards", "Jump cards", [
      ...textPair("heading", "Heading", "string", true),
      ...textPair("intro", "Intro", "text"),
      defineField({
        name: "cards",
        title: "Cards",
        type: "array",
        of: [{ type: "photoCard" }],
        validation: (r) =>
          r.length(4).custom((cards: unknown) => {
            const list = (cards ?? []) as Array<{ linkCta?: { url?: string; urlEs?: string } }>;
            return JUMP_ANCHORS.every((anchor, i) => {
              const link = list[i]?.linkCta;
              return link?.url === anchor && (!link.urlEs?.trim() || link.urlEs === anchor);
            })
              ? true
              : `Cards must link to ${JUMP_ANCHORS.join(", ")} in order`;
          }),
      }),
    ]),
    defineField({ name: "membershipLockup", title: "Membership lockup", type: "lockup48" }),
    defineField({ name: "membershipForm", title: "Membership form", type: "formConfig" }),
    defineField({ name: "volunteerLockup", title: "Volunteer lockup", type: "lockup48" }),
    defineField({ name: "volunteerForm", title: "Volunteer form", type: "formConfig" }),
    defineField({ name: "chaptersLockup", title: "Chapters lockup", type: "lockup48" }),
    sectionObject("selectedPartnersCarousel", "Selected partners carousel", [
      ...textPair("heading", "Heading", "string", true),
      ...textPair("intro", "Intro", "text"),
      refList("partners", "Partners", "partner"),
    ]),
    defineField({ name: "donateLockup", title: "Donate lockup", type: "lockup48" }),
    defineField({ name: "donateImage", title: "Donate image", type: "editorialImage" }),
    defineField({ name: "donateForm", title: "Donate form", type: "formConfig" }),
    ...signupOverrides(),
    seoField(),
  ],
  preview: { prepare: () => ({ title: "Get Involved" }) },
});

export const newsroomPage = defineType({
  name: "newsroomPage",
  title: "Newsroom",
  type: "document",
  groups: contentGroups,
  fields: [
    ...textPair("heroHeadline", "Hero headline", "string", true),
    ...textPair("heroSubcopy", "Hero subcopy", "text", true),
    ...textPair("taglineMarquee", "Tagline marquee", "string", true),
    ...textPair("latestHeading", "Latest heading", "string", true),
    ...textPair("socialHeading", "Social heading", "string", true),
    ...textPair("pressHeading", "Press heading", "string", true),
    ...textPair("latestArchiveCtaLabel", "Latest archive CTA label", "string", true),
    ...textPair("archiveHeroHeadline", "Archive hero headline", "string", true),
    ...textPair("archiveHeroSubcopy", "Archive hero subcopy", "text", true),
    ...textPair("archiveHeading", "Archive heading", "string", true),
    ...textPair("backToNewsroomLabel", "Back to newsroom label", "string", true),
    bottomImageField(),
    ...signupOverrides(),
    seoField(),
    defineField({ name: "archiveSeo", title: "Archive SEO", type: "seo", validation: (r) => r.required() }),
  ],
  preview: { prepare: () => ({ title: "Newsroom" }) },
});
