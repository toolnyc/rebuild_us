const image = { _type: "editorialImage", asset: { _type: "reference", _ref: "image-abcdef-1600x900-jpg" }, alt: "Fixture image", altEs: "Imagen de prueba" };
const block = (text, style = "normal") => ({ _type: "block", _key: text, style, markDefs: [], children: [{ _type: "span", _key: "span", text, marks: [] }] });
const link = (url, label = "Open link") => ({ url, label, labelEs: "  " });
const lockup = (heading) => ({ heading, body: [block(`${heading} contents`)] });
const secondary = (heroHeadline) => ({ heroHeadline, heroSubcopy: "Page introduction", bottomImage: image, taglineMarquee: "Mock tagline" });
const partners = ["Partner A", "Partner B", "Partner C", "Partner D"].map((name) => ({
  name, logo: image, photo: image, location: "Test location", category: "Relief partners", url: "https://example.com/partner",
}));
const articles = Array.from({ length: 11 }, (_, i) => ({
  _id: `latest-${String(i + 1).padStart(2, "0")}`, stream: "latest",
  slug: `story-${i + 1}`, title: `Mock story ${i + 1}`, titleEs: i === 0 ? "Historia de prueba" : null,
  publishedAt: "2026-11-22T12:00:00Z", category: "Report", author: "Fixture author", heroImage: image,
  body: [
    block(`Story ${i + 1} body heading`, "h2"), block("Subheading", "h3"),
    { ...block("List item"), listItem: "bullet", level: 1 },
    { ...image, _type: "image", _key: "inline", caption: "English caption", captionEs: "Leyenda" },
    { _type: "imagePair", _key: "pair", leftImage: image, rightImage: { ...image, altEs: "" } },
  ],
  bodyEs: i === 0 ? [block("\n  ")] : [],
  seo: { metaTitle: `Mock story ${i + 1}`, metaDescription: `Details for mock story ${i + 1}` },
}));
for (const stream of ["press"]) {
  for (let i = 1; i <= 4; i++) articles.push({
    _id: `${stream}-${i}`, stream, title: `${stream} card ${i}`, slug: `${stream}-${i}`,
    publishedAt: `2026-11-${20 - i}T12:00:00Z`, externalUrl: `https://example.com/${stream}-${i}`,
    category: "External", outlet: "Fixture press outlet",
  });
}
articles.unshift({ ...articles[0], _id: "reserved-archive", slug: "archive", title: "Reserved route collision" });

const guides = [
  { title: "Untranslated guide", titleEs: "  ", section: "insurance", fileUrl: "https://example.com/guide-en.pdf", fileUrlEs: "" },
  { title: "Translated guide", titleEs: "Guía traducida", section: "fema-government", fileUrl: "https://example.com/second-en.pdf", fileUrlEs: "https://example.com/second-es.pdf" },
  { title: "Third fixture guide", section: "disaster-tipsheets", fileUrl: "https://example.com/third.pdf" },
];

export default {
  settings: {
    showAnnouncement: true, announcementText: "Fixture announcement", announcementTextEs: "",
    announcementDestination: "/get-involved#membership", announcementCtaLabel: "Join",
    donateCampaignId: "MOCK-DONATE", currentlyWatching: [{ text: "Weather watch", textEs: null }],
    defaultSignupHeading: "Fixture signup", getInvolvedFormSrc: "https://act.rebuild.us/web/embed",
  },
  home: {
    heroSlides: ["First slide", "Second slide"].map((headline) => ({ headline, image, subcopy: "Mock home copy" })),
    headlineStatement: [block("Reusable headline")], headlineStatementEs: [], headlineSupport: "Statement support",
    photoCarousel: Array.from({ length: 4 }, () => ({ ...image })),
    photoCardsSection: {
      heading: "Explore", intro: "More ways to explore",
      cards: ["Fallback photo card", "Membership Hub", "Get involved"].map((title, i) =>
        ({ title, titleEs: "", image, linkCta: link(["/resources", "/membership-hub", "/get-involved"][i]) })),
    },
    marqueeOne: "Before highlight", marqueeOneEs: "Antes del destacado",
    highlightBlock: { heading: "Fixture highlight", body: "The highlight details", image, linkCta: link("/newsroom") },
    marqueeTwo: "Before second headline",
    secondHeadline: { heading: [block("Second fixture headline")], support: "Heading support" },
    surfaceCardsSection: { heading: "More links", intro: "Explore the site",
      cards: ["sage", "white", "yellow"].map((surface) => ({ title: "Surface card", body: "Some details", surface })) },
    marqueeThree: "Before resources",
    resourcesHeading: "Featured resources", resourcesIntro: [block("Mock resources intro")], featuredGuides: guides,
    midImage: image,
  },
  resources: { ...secondary("Fixture resources"), writtenGuidesHeading: "Written guides", writtenGuidesSubcopy: "Guide introduction" },
  membership: { ...secondary("Fixture membership"), cardsHeading: "Member links",
    hubCards: ["membership", "preferences", "donations"].map((slug) =>
      ({ title: `External ${slug}`, url: `https://example.com/${slug}`, icon: image })) },
  involved: {
    ...secondary("Fixture get involved"), topImage: image, donateImage: image,
    membershipMarquee: "Membership marquee", volunteerMarquee: "Volunteer marquee", donateMarquee: "Donate marquee",
    jumpCards: { heading: "How to help", intro: "Find your next step", cards: ["membership", "volunteer", "donate"].map((id) => ({ title: id, image, linkCta: link(`#${id}`) })) },
    membershipLockup: lockup("Membership"), volunteerLockup: lockup("Volunteer"), donateLockup: lockup("Donate"),
    membershipForm: { formSrc: "https://act.rebuild.us/membership/embed", fundraiseUpCampaignId: "MOCK-MEMBER", heading: "Member signup" },
    volunteerForm: { formSrc: "https://act.rebuild.us/volunteer/embed?existing=1", fundraiseUpCampaignId: "MOCK-VOLUNTEER", heading: "Volunteer signup" },
  },
  newsroom: {
    ...secondary("Fixture newsroom"), latestHeading: "Latest", pressHeading: "Press",
    archiveHeroHeadline: "Fixture archive", archiveHeroSubcopy: "Archive introduction", latestArchiveCtaLabel: "All latest stories", archiveHeading: "Browse archive", backToNewsroomLabel: "Back to newsroom",
    seo: { metaTitle: "Fixture newsroom meta", metaDescription: "Fixture newsroom description" },
    archiveSeo: { metaTitle: "Fixture archive meta", metaDescription: "Fixture archive description" },
    signupHeading: "Newsroom signup override",
  },
  utility: ["privacy", "terms", "donor-policy", "accessibility", "not-a-utility"].map((slug) => ({
    slug, navigationLabel: `${slug} nav label`, title: `${slug} page title`, ...secondary(`Fixture ${slug}`),
    sections: [{ ...lockup("Legal section"), headingEs: null, bodyEs: [] }],
    contactHeading: "Contact us", contactBody: [block("Send us a note")], contactCta: link("mailto:contact@example.com"),
  })),
  articles: articles.reverse(), partners,
  guides,
  videos: [{ title: "Fallback video", titleEs: null, youtubeUrl: "https://www.youtube.com/watch?v=abcdefghijk" }],
  share: [{ slug: "fixture-pdf", title: "Fallback PDF", titleEs: " ", fileUrl: "https://example.com/share-en.pdf", fileUrlEs: null }],
};
