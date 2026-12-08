import { defineType, defineField } from "sanity";

const visibleField = defineField({
  name: "visible",
  title: "Visible",
  type: "boolean",
  initialValue: false,
});

export const privacyPage = defineType({
  name: "privacyPage",
  title: "Privacy",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      initialValue: "Privacy Policy",
    }),
    visibleField,
    defineField({
      name: "body",
      title: "Body",
      type: "array",
      of: [{ type: "block" }],
    }),
    defineField({
      name: "titleEs",
      title: "Title (Español)",
      type: "string",
    }),
    defineField({
      name: "bodyEs",
      title: "Body (Español)",
      type: "array",
      of: [{ type: "block" }],
    }),
  ],
});

const stubPage = (name: string, title: string) =>
  defineType({
    name,
    title,
    type: "document",
    fields: [
      defineField({
        name: "title",
        title: "Title",
        type: "string",
        initialValue: title,
      }),
      visibleField,
    ],
  });

export const resourcesPage = defineType({
  name: "resourcesPage",
  title: "Resources",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      initialValue: "Resources",
    }),
    visibleField,
    defineField({
      name: "heroHeadline",
      title: "Hero headline",
      type: "string",
      initialValue: "Resources",
    }),
    defineField({
      name: "heroSubcopy",
      title: "Hero subcopy",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "writtenGuidesHeading",
      title: "Written Guides heading",
      type: "string",
      initialValue: "Written Guides",
    }),
    defineField({
      name: "writtenGuidesSubcopy",
      title: "Written Guides subcopy",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "videoLibraryHeading",
      title: "Video Library heading",
      type: "string",
      initialValue: "Video Library",
    }),
    defineField({
      name: "newsletterCopy",
      title: "Newsletter copy",
      type: "string",
    }),
    defineField({
      name: "newsletterFinePrint",
      title: "Newsletter fine print",
      type: "string",
    }),

    defineField({ name: "signupHeading", title: "Signup heading", type: "string" }),
    defineField({ name: "signupSubcopy", title: "Signup subcopy", type: "text" }),
    defineField({ name: "taglineMarquee", title: "Tagline marquee", type: "string" }),
    defineField({ name: "taglineMarqueeEs", title: "Tagline marquee (Español)", type: "string" }),
    defineField({ name: "bottomImage", title: "Bottom image", type: "editorialImage" }),
    defineField({ name: "seo", title: "SEO", type: "seo" }),

    // Español
    ...[
      ["titleEs", "Title (Español)"],
      ["heroHeadlineEs", "Hero headline (Español)"],
      ["writtenGuidesHeadingEs", "Written Guides heading (Español)"],
      ["videoLibraryHeadingEs", "Video Library heading (Español)"],
      ["newsletterCopyEs", "Newsletter copy (Español)"],
      ["newsletterFinePrintEs", "Newsletter fine print (Español)"],
      ["signupHeadingEs", "Signup heading (Español)"],
    ].map(([name, title]) =>
      defineField({ name, title, type: "string" }),
    ),
    defineField({
      name: "heroSubcopyEs",
      title: "Hero subcopy (Español)",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "writtenGuidesSubcopyEs",
      title: "Written Guides subcopy (Español)",
      type: "text",
      rows: 3,
    }),
  ],
});

export const aboutPage = stubPage("aboutPage", "About");
export const newsPage = stubPage("newsPage", "News");
export const contactPage = stubPage("contactPage", "Contact");
export const caseStudiesPage = stubPage("caseStudiesPage", "Case Studies");
export const memberPortalPage = stubPage("memberPortalPage", "Member Portal");
