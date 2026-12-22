import { defineField, defineType, type ArrayDefinition, type FieldDefinition } from "sanity";

type ArrayOf = ArrayDefinition["of"];

export const contentGroups = [
  { name: "content", title: "Content", default: true },
  { name: "es", title: "Español" },
];

// CTA targets: relative paths, same-page anchors, mailto, or https.
export const linkTarget = (value: string | undefined) =>
  !value || /^(\/|#|https?:\/\/|mailto:)/.test(value)
    ? true
    : "Use a /path, #anchor, mailto:, or https:// URL";

// True when exactly one of the two values is set.
const present = (value: unknown) => typeof value === "string" ? Boolean(value.trim()) : Boolean(value);
export const exactlyOne = (a: unknown, b: unknown, message: string) =>
  present(a) !== present(b) ? true : message;

const LINK_ANNOTATION = {
  name: "link",
  type: "object" as const,
  title: "Link",
  fields: [defineField({
    name: "href", type: "url", title: "URL",
    validation: (r) => r.uri({ allowRelative: true, scheme: ["http", "https", "mailto", "tel"] }),
  })],
};

const DECORATORS = [
  { title: "Strong", value: "strong" },
  { title: "Emphasis", value: "em" },
  { title: "Highlight", value: "highlight" },
];

const headingOf = (): ArrayOf => [
  {
    type: "block",
    styles: [{ title: "Normal", value: "normal" }],
    lists: [],
    marks: { decorators: DECORATORS, annotations: [LINK_ANNOTATION] },
  },
];

// Body copy: H2/H3, lists, and inline images. Images use the editorialImage shape.
const bodyOf = (): ArrayOf => [
  {
    type: "block",
    styles: [
      { title: "Normal", value: "normal" },
      { title: "Heading 2", value: "h2" },
      { title: "Heading 3", value: "h3" },
    ],
    lists: [
      { title: "Bullet", value: "bullet" },
      { title: "Numbered", value: "number" },
    ],
    marks: { decorators: DECORATORS, annotations: [LINK_ANNOTATION] },
  },
  { type: "editorialImage" },
  { type: "imagePair" },
];

type TextKind = "string" | "text";

// English field plus optional Spanish twin. Blank Spanish falls back to English at render time (ADR-0014).
export const textPair = (
  name: string,
  title: string,
  kind: TextKind = "string",
  required = false,
) => [
  defineField({
    name,
    title,
    type: kind,
    validation: (r) => (required ? r.required() : r),
  }),
  defineField({
    name: `${name}Es`,
    title: `${title} (Español)`,
    type: kind,
    group: "es",
  }),
];

export const headingPair = (name: string, title: string, required = false) => [
  defineField({ name, title, type: "array", of: headingOf(), validation: (r) => required ? r.required().min(1) : r }),
  defineField({
    name: `${name}Es`,
    title: `${title} (Español)`,
    type: "array",
    group: "es",
    of: headingOf(),
  }),
];

export const bodyPair = (name: string, title: string, required: boolean | "latest" = false) => [
  defineField({ name, title, type: "array", of: bodyOf(), validation: (r) => required === true
    ? r.required().min(1)
    : required === "latest"
      ? r.custom((value, ctx) => ctx.document?.stream !== "latest" || value?.some((block) => {
        const item = block as { _type?: string; children?: { text?: string }[] };
        return item._type !== "block" || item.children?.some(({ text }) => text?.trim());
      }) || "Latest articles need a body")
      : r }),
  defineField({
    name: `${name}Es`,
    title: `${title} (Español)`,
    type: "array",
    group: "es",
    of: bodyOf(),
  }),
];

// Named object that groups fields under the content/es tabs.
export const sectionObject = (
  name: string,
  title: string,
  fields: FieldDefinition[],
) => defineField({ name, title, type: "object", groups: contentGroups, fields });

export const editorialImage = defineType({
  name: "editorialImage",
  title: "Editorial image",
  type: "image",
  options: { hotspot: true },
  fields: [
    defineField({
      name: "alt",
      title: "Alt text",
      type: "string",
      description: "Describe the image. Leave blank only when Decorative is on.",
      validation: (r) =>
        r.custom((alt, ctx) => {
          const parent = ctx.parent as { decorative?: boolean } | undefined;
          return alt?.trim() || parent?.decorative
            ? true
            : "Add alt text, or mark the image as decorative";
        }),
    }),
    defineField({ name: "altEs", title: "Alt text (Español)", type: "string" }),
    defineField({
      name: "decorative",
      title: "Decorative (no alt text needed)",
      type: "boolean",
      initialValue: false,
    }),
    defineField({ name: "caption", title: "Caption", type: "string" }),
    defineField({ name: "captionEs", title: "Caption (Español)", type: "string" }),
  ],
});

export const imagePair = defineType({
  name: "imagePair",
  title: "Image pair",
  type: "object",
  fields: [
    defineField({ name: "leftImage", title: "Left image", type: "editorialImage", validation: (r) => r.required() }),
    defineField({ name: "rightImage", title: "Right image", type: "editorialImage", validation: (r) => r.required() }),
  ],
});

const linkLike = (name: string, title: string) =>
  defineType({
    name,
    title,
    type: "object",
    groups: contentGroups,
    fields: [
      ...textPair("label", "Label", "string", true),
      defineField({
        name: "url",
        title: "URL",
        type: "string",
        validation: (r) => r.required().custom(linkTarget),
      }),
      defineField({
        name: "urlEs",
        title: "URL (Español)",
        type: "string",
        group: "es",
        validation: (r) => r.custom(linkTarget),
      }),
    ],
  });

export const linkCta = linkLike("linkCta", "Link");
export const contactCta = linkLike("contactCta", "Contact CTA");

export const heroSlide = defineType({
  name: "heroSlide",
  title: "Hero slide",
  type: "object",
  groups: contentGroups,
  fields: [
    ...textPair("headline", "Headline", "string", true),
    ...textPair("emphasis", "Emphasized span (optional)"),
    ...textPair("subcopy", "Subcopy", "text", true),
    defineField({
      name: "image",
      title: "Image",
      type: "editorialImage",
      validation: (r) => r.required(),
    }),
    defineField({ name: "linkCta", title: "Link", type: "linkCta" }),
  ],
  preview: { select: { title: "headline", media: "image" } },
});

export const surfaceCard = defineType({
  name: "surfaceCard",
  title: "Surface card",
  type: "object",
  groups: contentGroups,
  fields: [
    ...textPair("title", "Title", "string", true),
    ...textPair("emphasis", "Emphasized span (optional)"),
    ...textPair("body", "Body", "text", true),
    defineField({
      name: "surface",
      title: "Surface",
      description: "On the Home page, cards use the uniform paper treatment regardless of this selection.",
      type: "string",
      initialValue: "white",
      options: {
        list: [
          { title: "White", value: "white" },
          { title: "Yellow", value: "yellow" },
          { title: "Sage", value: "sage" },
          { title: "Orange", value: "orange" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required(),
    }),
    defineField({ name: "linkCta", title: "Link", type: "linkCta" }),
  ],
  preview: { select: { title: "title" } },
});

export const photoCard = defineType({
  name: "photoCard",
  title: "Photo card",
  type: "object",
  groups: contentGroups,
  fields: [
    ...textPair("title", "Title", "string", true),
    defineField({
      name: "image",
      title: "Image",
      type: "editorialImage",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "linkCta",
      title: "Link",
      type: "linkCta",
      validation: (r) => r.required(),
    }),
  ],
  preview: { select: { title: "title", media: "image" } },
});

export const lockup48 = defineType({
  name: "lockup48",
  title: "Lockup (heading + body)",
  type: "object",
  groups: contentGroups,
  fields: [
    ...textPair("heading", "Heading", "string", true),
    defineField({
      name: "headingSize",
      title: "Heading size",
      type: "string",
      initialValue: "h2",
      options: {
        list: [
          { title: "H2", value: "h2" },
          { title: "H3", value: "h3" },
        ],
        layout: "radio",
      },
    }),
    ...bodyPair("body", "Body", true),
    defineField({
      name: "bodyScale",
      title: "Body scale",
      type: "string",
      initialValue: "body",
      options: {
        list: [
          { title: "Lead", value: "lead" },
          { title: "Body", value: "body" },
        ],
        layout: "radio",
      },
    }),
    defineField({ name: "linkCta", title: "Link", type: "linkCta" }),
  ],
  preview: { select: { title: "heading" } },
});

export const formConfig = defineType({
  name: "formConfig",
  title: "Form embed",
  type: "object",
  groups: contentGroups,
  fields: [
    ...textPair("heading", "Heading", "string", true),
    ...textPair("subcopy", "Subcopy", "text", true),
    defineField({
      name: "formSrc",
      title: "Form embed URL",
      type: "string",
      description: "Approved Solidarity Tech embed URL (https://act.rebuild.us/.../embed).",
      validation: (r) =>
        r.required().custom((value) =>
          !value || /^https:\/\/act\.rebuild\.us\/[^?#]+\/embed(?:[?#].*)?$/.test(value)
            ? true
            : "Use an https://act.rebuild.us/.../embed URL",
        ),
    }),
    defineField({
      name: "fundraiseUpCampaignId",
      title: "Fundraise Up campaign ID (optional)",
      type: "string",
      description: "When set, opens this checkout after this form submits.",
    }),
  ],
});

export const highlightBlock = defineType({
  name: "highlightBlock",
  title: "Highlight block",
  type: "object",
  groups: contentGroups,
  fields: [
    ...textPair("heading", "Heading", "string", true),
    ...textPair("body", "Body", "text", true),
    defineField({ name: "image", title: "Image", type: "editorialImage", validation: (r) => r.required().assetRequired() }),
    defineField({ name: "linkCta", title: "Link", type: "linkCta" }),
  ],
  preview: { select: { title: "heading", media: "image" } },
});

export const headlineSection = defineType({
  name: "headlineSection",
  title: "Headline section",
  type: "object",
  groups: contentGroups,
  fields: [
    ...headingPair("heading", "Heading"),
    ...textPair("support", "Support", "text"),
  ],
  preview: { select: { title: "support" } },
});

export const seo = defineType({
  name: "seo",
  title: "SEO",
  type: "object",
  groups: contentGroups,
  fields: [
    ...textPair("metaTitle", "Meta title", "string", true),
    ...textPair("metaDescription", "Meta description", "text", true),
    defineField({
      name: "socialImage",
      title: "Social image",
      type: "image",
      description: "Optional. Falls back to the page or story hero image.",
    }),
  ],
});

export const imageText = defineType({
  name: "imageText",
  title: "Image and text",
  type: "object",
  groups: contentGroups,
  fields: [
    defineField({ name: "image", title: "Image", type: "editorialImage", validation: (r) => r.required() }),
    ...textPair("heading", "Heading", "string", true),
    ...textPair("body", "Body", "text", true),
  ],
  preview: { select: { title: "heading", media: "image" } },
});

export const testimonial = defineType({
  name: "testimonial",
  title: "Testimonial",
  type: "object",
  groups: contentGroups,
  fields: [
    ...textPair("quote", "Quote", "text", true),
    defineField({ name: "name", title: "Name", type: "string", validation: (r) => r.required() }),
    ...textPair("role", "Role"),
    defineField({ name: "organization", title: "Organization", type: "string" }),
    defineField({ name: "image", title: "Image", type: "editorialImage" }),
  ],
  preview: { select: { title: "name", media: "image" } },
});

export const donateCard = defineType({
  name: "donateCard",
  title: "Donate card",
  type: "object",
  groups: contentGroups,
  fields: [
    ...textPair("title", "Title", "string", true),
    ...textPair("note", "Note", "text", true),
    ...textPair("ctaLabel", "Button label", "string", true),
    defineField({
      name: "entity",
      title: "Entity",
      type: "string",
      options: { list: [{ title: "Association", value: "association" }, { title: "Rebuild Us", value: "rebuild-us" }] },
      validation: (r) => r.required(),
    }),
  ],
  preview: { select: { title: "title" } },
});
