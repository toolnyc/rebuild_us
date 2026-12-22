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
    defineField({
      name: "photoCarousel",
      title: "Photo carousel",
      type: "array",
      of: [{ type: "editorialImage" }],
      validation: (r) => r.required().min(3),
    }),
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
    ...textPair("marqueeOne", "Marquee before highlight"),
    defineField({ name: "highlightBlock", title: "Highlight block", type: "highlightBlock" }),
    ...textPair("marqueeTwo", "Marquee before second headline"),
    defineField({ name: "secondHeadline", title: "Second headline", type: "headlineSection" }),
    ...textPair("marqueeThree", "Marquee before resources"),
    midImageField(),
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
const JUMP_ANCHORS = ["#membership", "#volunteer", "#donate"];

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
          r.length(3).custom((cards: unknown) => {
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
    ...textPair("membershipMarquee", "Membership marquee"),
    defineField({ name: "membershipLockup", title: "Membership lockup", type: "lockup48" }),
    defineField({
      name: "existingMembersLockup",
      title: "Existing members lockup (optional)",
      description: "Requires heading, body, and a mailto: link CTA to display.",
      type: "lockup48",
    }),
    defineField({ name: "membershipForm", title: "Membership form", type: "formConfig" }),
    ...textPair("volunteerMarquee", "Volunteer marquee"),
    defineField({ name: "volunteerLockup", title: "Volunteer lockup", type: "lockup48" }),
    defineField({ name: "volunteerForm", title: "Volunteer form", type: "formConfig" }),
    ...textPair("donateMarquee", "Donate marquee"),
    defineField({ name: "donateLockup", title: "Donate lockup", type: "lockup48" }),
    defineField({ name: "donateImage", title: "Donate image", type: "editorialImage" }),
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

export const rebuildUsPage = defineType({
  name: "rebuildUsPage",
  title: "Rebuild Us",
  type: "document",
  groups: contentGroups,
  fields: [
    defineField({ name: "heroSlides", title: "Hero slides", type: "array", of: [{ type: "heroSlide" }], validation: (r) => r.required().min(1) }),
    ...textPair("taglineMarquee", "Tagline marquee"),
    defineField({ name: "introHeadline", title: "Intro headline", type: "headlineSection" }),
    defineField({ name: "photoCarousel", title: "Photo carousel", type: "array", of: [{ type: "editorialImage" }], validation: (r) => r.min(3) }),
    ...textPair("pillarsMarquee", "Pillars marquee"),
    defineField({ name: "pillars", title: "Pillars", type: "array", of: [{ type: "imageText" }], validation: (r) => r.length(3) }),
    midImageField(),
    defineField({ name: "partnersHeadline", title: "Partners headline", type: "headlineSection" }),
    sectionObject("partnersCarousel", "Partners carousel", [
      ...textPair("heading", "Heading"),
      ...textPair("intro", "Intro", "text"),
      refList("partners", "Partners", "partner"),
    ]),
    defineField({ name: "partnersLockup", title: "Partners lockup", type: "lockup48" }),
    ...textPair("testimonialsMarquee", "Testimonials marquee"),
    defineField({ name: "testimonials", title: "Testimonials", type: "array", of: [{ type: "testimonial" }] }),
    defineField({ name: "supportLockup", title: "Support lockup", type: "lockup48" }),
    ...textPair("policiesMarquee", "Policies marquee"),
    defineField({ name: "policiesHeadline", title: "Policies headline", type: "headlineSection" }),
    defineField({ name: "disclosuresLockup", title: "Disclosures lockup", type: "lockup48" }),
    defineField({ name: "privacyLockup", title: "Privacy lockup", type: "lockup48" }),
    bottomImageField(),
    ...signupOverrides(),
    seoField(),
  ],
  preview: { prepare: () => ({ title: "Rebuild Us" }) },
});

export const donatePage = defineType({
  name: "donatePage",
  title: "Donate",
  type: "document",
  groups: contentGroups,
  fields: [
    ...textPair("heroHeadline", "Hero headline", "string", true),
    ...textPair("heroSubcopy", "Hero subcopy", "text", true),
    ...textPair("taglineMarquee", "Tagline marquee"),
    defineField({ name: "introHeadline", title: "Intro headline", type: "headlineSection" }),
    sectionObject("donateCards", "Donate cards", [
      ...textPair("heading", "Heading"),
      ...textPair("intro", "Intro", "text"),
      defineField({
        name: "cards", title: "Cards", type: "array", of: [{ type: "donateCard" }],
        validation: (r) => r.required().length(2).custom((cards) => {
          if (!cards || cards.length !== 2) return true;
          const entities = cards.map((card) => (card as { entity?: string }).entity);
          return (entities.includes("association") && entities.includes("rebuild-us")) || "Add one card for each entity";
        }),
      }),
    ]),
    ...textPair("waysMarquee", "Ways to give marquee"),
    defineField({ name: "waysToGive", title: "Ways to give", type: "array", of: [{ type: "lockup48" }], validation: (r) => r.length(4) }),
    midImageField(),
    defineField({ name: "closingHeadline", title: "Closing headline", type: "headlineSection" }),
    defineField({ name: "disclosuresLockup", title: "Disclosures lockup", type: "lockup48" }),
    defineField({ name: "contactLockup", title: "Contact lockup", type: "lockup48" }),
    bottomImageField(),
    ...signupOverrides(),
    seoField(),
  ],
  preview: { prepare: () => ({ title: "Donate" }) },
});
