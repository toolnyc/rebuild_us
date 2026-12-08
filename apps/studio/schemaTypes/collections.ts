import { defineField, defineType } from "sanity";
import {
  bodyPair,
  contentGroups,
  exactlyOne,
  linkTarget,
  textPair,
} from "./shared";

const orderingByOrder = {
  title: "Order",
  name: "orderAsc",
  by: [{ field: "order", direction: "asc" as const }],
};

export const partner = defineType({
  name: "partner",
  title: "Partner",
  type: "document",
  groups: contentGroups,
  orderings: [orderingByOrder],
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "logo",
      title: "Logo",
      type: "image",
      description: "No alt text needed; the partner name is shown beside the logo.",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "photo",
      title: "Photo (optional)",
      type: "editorialImage",
      description: "When supplied, the partner carousel uses this photo instead of the logo.",
    }),
    ...textPair("location", "Location", "string", true),
    ...textPair("category", "Category", "string", true),
    defineField({ name: "url", title: "Website URL", type: "url" }),
    defineField({ name: "order", title: "Order", type: "number" }),
  ],
  preview: { select: { title: "name", subtitle: "location" } },
});

const RESERVED_NEWS_SLUGS = ["archive"];
const NEWS_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const newsArticle = defineType({
  name: "newsArticle",
  title: "News Article",
  type: "document",
  groups: contentGroups,
  fields: [
    ...textPair("title", "Title", "string", true),
    defineField({
      name: "slug",
      title: "URL slug",
      description: "Required for Latest stories only.",
      type: "slug",
      options: { source: "title" },
      validation: (r) =>
        r.custom(async (slug, context) => {
          const doc = context.document as { stream?: string; _id?: string } | undefined;
          const value = slug?.current;
          if (value && RESERVED_NEWS_SLUGS.includes(value)) return `"${value}" is reserved`;
          if (doc?.stream !== "latest") return true;
          if (!value) return "Latest articles need a URL slug";
          if (!NEWS_SLUG_PATTERN.test(value)) {
            return "Use only lowercase letters, numbers, and single hyphens";
          }
          const client = context.getClient({ apiVersion: "2024-01-01" });
          const id = doc?._id?.replace(/^drafts\./, "") ?? "";
          const duplicate = await client.fetch(
            `*[_type == "newsArticle" && slug.current == $slug && !(_id in [$id, $draftId])][0]._id`,
            { slug: value, id, draftId: `drafts.${id}` },
          );
          return duplicate ? "Another news article already uses this slug" : true;
        }),
    }),
    defineField({
      name: "stream",
      title: "Stream",
      type: "string",
      initialValue: "latest",
      options: {
        list: [
          { title: "Latest (story page)", value: "latest" },
          { title: "Press (external link)", value: "press" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required(),
    }),
    ...textPair("category", "Category", "string", true),
    defineField({
      name: "publishedAt",
      title: "Published at",
      type: "datetime",
      validation: (r) => r.required(),
    }),
    defineField({ name: "author", title: "Author", type: "string" }),
    ...textPair("storyHeadline", "Story headline (if different from the card title)"),
    ...textPair("storySubcopy", "Story introduction", "text"),
    defineField({
      name: "outlet",
      title: "Press outlet",
      type: "string",
      validation: (r) => r.custom((value, { document }) =>
        document?.stream !== "press" || Boolean(value?.trim()) || "Press items need an outlet"),
    }),
    defineField({
      name: "heroImage",
      title: "Hero image",
      type: "editorialImage",
      validation: (r) => r.custom((value, { document }) => {
        const image = value as { asset?: { _ref?: string } } | undefined;
        return document?.stream !== "latest" || Boolean(image?.asset?._ref) || "Latest stories need a hero image";
      }),
    }),
    defineField({
      name: "externalUrl",
      title: "External URL",
      type: "url",
      description: "Required for Press items.",
      validation: (r) =>
        r.custom((value, ctx) => {
          const doc = ctx.document as { stream?: string } | undefined;
          if (doc?.stream === "latest" || value) return true;
          return "Press items need an external URL";
        }),
    }),
    defineField({
      name: "externalUrlEs",
      title: "External URL (Español)",
      type: "url",
      group: "es",
    }),
    ...bodyPair("body", "Body", "latest"),
    defineField({ name: "seo", title: "SEO", type: "seo",
      validation: (r) => r.custom((value, { document }) => document?.stream !== "latest" || !!value || "Latest stories need SEO metadata"),
    }),
  ],
  preview: { select: { title: "title", subtitle: "stream" } },
});

const UTILITY_SLUGS = ["privacy", "terms", "donor-policy", "accessibility"];

export const utilityPage = defineType({
  name: "utilityPage",
  title: "Utility Page",
  type: "document",
  groups: contentGroups,
  fields: [
    defineField({
      name: "parent",
      title: "Parent page",
      type: "string",
      description: "Leave empty for a root-level policy.",
      options: { list: [{ title: "Rebuild Us", value: "rebuild-us" }] },
      validation: (r) => r.custom((value) => !value || value === "rebuild-us" || "Use Rebuild Us or leave empty"),
    }),
    ...textPair("navigationLabel", "Navigation label", "string", true),
    ...textPair("title", "Title", "string", true),
    defineField({
      name: "slug",
      title: "URL slug",
      type: "slug",
      description: "Root: privacy, terms, donor-policy or accessibility. Under Rebuild Us: privacy only.",
      options: {
        source: "title",
        // Rule below owns uniqueness, including the parent and draft ID.
        isUnique: () => true,
      },
      validation: (r) =>
        r.required().custom(async (slug, context) => {
          const value = slug?.current ?? "";
          const doc = context.document as { _id?: string; parent?: string } | undefined;
          const parent = doc?.parent || "";
          const allowed = parent === "rebuild-us" ? ["privacy"] : UTILITY_SLUGS;
          if (!allowed.includes(value)) return `Use one of: ${allowed.join(", ")}`;
          const client = context.getClient({ apiVersion: "2024-01-01" });
          const id = doc?._id?.replace(/^drafts\./, "") ?? "";
          const duplicate = await client.fetch(
            `*[_type == "utilityPage" && slug.current == $slug && coalesce(parent, "") == $parent && !(_id in [$id, $draftId])][0]._id`,
            { slug: value, parent, id, draftId: `drafts.${id}` },
          );
          return duplicate ? "Another utility page under this parent already uses this slug" : true;
        }),
    }),
    ...textPair("heroSubcopy", "Hero subcopy", "text"),
    defineField({ name: "heroCta", title: "Hero CTA", type: "linkCta" }),
    ...textPair("taglineMarquee", "Tagline marquee"),
    ...bodyPair("intro", "Intro"),
    defineField({
      name: "sections",
      title: "Sections",
      type: "array",
      of: [
        {
          type: "object",
          name: "utilitySection",
          groups: contentGroups,
          fields: [
            ...textPair("heading", "Heading", "string", true),
            ...bodyPair("body", "Body", true),
          ],
          preview: { select: { title: "heading" } },
        },
      ],
    }),
    ...textPair("contactHeading", "Contact heading", "string", true),
    ...bodyPair("contactBody", "Contact body", true),
    defineField({ name: "contactCta", title: "Contact CTA", type: "contactCta" }),
    defineField({ name: "bottomImage", title: "Bottom image", type: "editorialImage" }),
    defineField({ name: "seo", title: "SEO", type: "seo", validation: (r) => r.required() }),
  ],
  preview: { select: { title: "navigationLabel", subtitle: "slug.current" } },
});
