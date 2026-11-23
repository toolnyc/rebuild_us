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
  publishedAt: "2026-11-22T12:00:00Z", category: "Report", heroImage: image,
  body: [
    block(`Story ${i + 1} body heading`, "h2"), block("Subheading", "h3"),
    { ...block("List item"), listItem: "bullet", level: 1 },
    { ...image, _type: "image", _key: "inline", caption: "English caption", captionEs: "Leyenda" },
    { _type: "imagePair", _key: "pair", leftImage: image, rightImage: { ...image, altEs: "" } },
  ],
  bodyEs: i === 0 ? [block("\n  ")] : [],
  seo: { metaTitle: `Mock story ${i + 1}`, metaDescription: `Details for mock story ${i + 1}` },
}));
for (const stream of ["social", "press"]) {
  for (let i = 1; i <= 4; i++) articles.push({
    _id: `${stream}-${i}`, stream, title: `${stream} card ${i}`, slug: `${stream}-${i}`,
    publishedAt: `2026-11-${20 - i}T12:00:00Z`, externalUrl: `https://example.com/${stream}-${i}`,
    category: "External", heroImage: image,
  });
}
articles.unshift({ ...articles[0], _id: "reserved-archive", slug: "archive", title: "Reserved route collision" });

export default {
  settings: {
    showAnnouncement: true, announcementText: "Fixture announcement", announcementTextEs: "",
    announcementDestination: "/get-involved#membership", announcementCtaLabel: "Join",
    donateCampaignId: "MOCK-DONATE", currentlyWatching: [{ text: "Weather watch", textEs: null }],
    defaultSignupHeading: "Fixture signup", getInvolvedFormSrc: "https://act.rebuild.us/web/embed",
  },
  home: {
    heroSlides: ["First slide", "Second slide"].map((headline) => ({ headline, image, subcopy: "Mock home copy" })),
    headlineStatement: [block("Reusable headline")], headlineStatementEs: [],
    photoCardsSection: { heading: "Explore", cards: [{ title: "Fallback photo card", titleEs: "", image, linkCta: link("/network") }] },
    surfaceCardsSection: { heading: "More links", cards: [{ title: "Surface card", body: "Some details", surface: "sage" }] },
    featuredCampaigns: [
      { ...lockup("Relief appeal"), title: "Relief appeal", image, status: "Active", description: [block("Help the community")], ctaLabel: "Contribute", fundraiseUpCampaignId: "MOCK-RELIEF" },
      { title: "Campaign link", image, status: "Active", ctaLabel: "External action", ctaUrl: "https://example.com/campaign" },
    ],
    midImage: image,
  },
  network: { ...secondary("Fixture network"), topImage: image, midImage: image, missionLockup: lockup("Fixture mission"), stats: [{ value: "100", valueEs: "", label: "Sample number" }] },
  resources: { ...secondary("Fixture resources"), writtenGuidesHeading: "Written guides" },
  membership: { ...secondary("Fixture membership"), hubCards: [{ title: "External membership", url: "https://example.com/membership", icon: image }] },
  involved: {
    ...secondary("Fixture get involved"), topImage: image,
    jumpCards: { heading: "How to help", cards: ["membership", "volunteer", "chapters", "donate"].map((id) => ({ title: id, image, linkCta: link(`#${id}`) })) },
    membershipLockup: lockup("Membership"), volunteerLockup: lockup("Volunteer"), chaptersLockup: lockup("Chapters"), donateLockup: lockup("Donate"),
    membershipForm: { formSrc: "https://act.rebuild.us/membership/embed", fundraiseUpCampaignId: "MOCK-MEMBER", heading: "Member signup" },
    volunteerForm: { formSrc: "https://act.rebuild.us/volunteer/embed?existing=1", fundraiseUpCampaignId: "MOCK-VOLUNTEER", heading: "Volunteer signup" },
    selectedPartnersCarousel: { heading: "Selected partners", partners },
  },
  newsroom: {
    ...secondary("Fixture newsroom"), latestHeading: "Latest", socialHeading: "Social", pressHeading: "Press",
    archiveHeroHeadline: "Fixture archive", latestArchiveCtaLabel: "All latest stories", archiveHeading: "Browse archive", backToNewsroomLabel: "Back to newsroom",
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
  guides: [
    { title: "Untranslated guide", titleEs: "  ", section: "insurance", fileUrl: "https://example.com/guide-en.pdf", fileUrlEs: "" },
    { title: "Translated guide", titleEs: "Guía traducida", section: "fema-government", fileUrl: "https://example.com/second-en.pdf", fileUrlEs: "https://example.com/second-es.pdf" },
  ],
  videos: [{ title: "Fallback video", titleEs: null, youtubeUrl: "https://www.youtube.com/watch?v=abcdefghijk" }],
  share: [{ slug: "fixture-pdf", title: "Fallback PDF", titleEs: " ", fileUrl: "https://example.com/share-en.pdf", fileUrlEs: null }],
};
