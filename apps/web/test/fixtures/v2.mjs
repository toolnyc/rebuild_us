const image = { _type: "editorialImage", asset: { _type: "reference", _ref: "image-abcdef-1600x900-jpg" }, alt: "Fixture image", altEs: "Imagen de prueba" };
const block = (text, style = "normal") => ({ _type: "block", _key: text, style, markDefs: [], children: [{ _type: "span", _key: "span", text, marks: [] }] });
const richBlock = { _type: "block", _key: "rich", style: "normal", markDefs: [{ _key: "rich-link", _type: "link", href: "https://example.com/rich" }], children: [{ _type: "span", _key: "rich-span", text: "Rich link", marks: ["rich-link"] }] };
const relativeBlock = {
  _type: "block", _key: "relative", style: "normal",
  markDefs: [
    { _key: "resources", _type: "link", href: "/resources" },
    { _key: "file", _type: "link", href: "/files/guide.pdf" },
  ],
  children: [
    { _type: "span", _key: "resources", text: "resources", marks: ["resources"] },
    { _type: "span", _key: "space", text: " and ", marks: [] },
    { _type: "span", _key: "file", text: "PDF guide", marks: ["file"] },
  ],
};
const link = (url, label = "Open link") => ({ url, label, labelEs: "  " });
const lockup = (heading) => ({ heading, body: [block(`${heading} contents`)] });
const secondary = (heroHeadline) => ({ heroHeadline, heroSubcopy: "Page introduction", bottomImage: image, taglineMarquee: "Mock tagline" });
const partners = ["Partner A", "Partner B", "Partner C", "Partner D"].map((name) => ({
  name, logo: image, photo: image, location: "Test location", category: "Relief partners", url: "https://example.com/partner",
}));
const articles = Array.from({ length: 11 }, (_, i) => ({
  _id: `latest-${String(i + 1).padStart(2, "0")}`, stream: "latest",
  slug: `story-${i + 1}`,
  title: i === 1
    ? "A deliberately long wrapping headline for testing multiline underline reveal across multiple lines"
    : `Mock story ${i + 1}`,
  titleEs: i === 0 ? "Historia de prueba" : i === 1 ? "Un titular largo en varias líneas para probar el subrayado animado" : null,
  publishedAt: "2026-11-22T12:00:00Z", category: "Report", author: "Fixture author", heroImage: image,
  body: [
    relativeBlock,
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
    announcementDestination: "/get-involved#membership", announcementCtaLabel: "Join →",
    donateCampaignId: "MOCK-DONATE", rebuildUsCampaignId: "MOCK-REBUILD-US",
    navResourcesEs: "Recursos", navCloseEs: "Cerrar", footerGetInvolvedEs: "Participa", footerCopyrightEs: "© Organizing Resilience, 2026. Todos los derechos reservados.",
    currentlyWatching: [{ text: "Weather watch", textEs: null, url: "https://example.com/watch" }],
    defaultSignupHeading: "Fixture signup", getInvolvedFormSrc: "https://act.rebuild.us/web/embed", instagramUrl: "https://www.instagram.com/rebuildus",
  },
  home: {
    heroSlides: [
      { headline: "First slide", image, subcopy: "Mock home copy", linkCta: { url: "/resources", label: "Learn more →", labelEs: "Más información →" } },
      { headline: "Second slide", image, subcopy: "Second slide copy", linkCta: link("/membership-hub", "Join the hub") },
      { headline: "Third slide", image, subcopy: "Third slide copy", linkCta: link("/donate", "Give today") },
      { headline: "Fourth slide", image, subcopy: "Fourth slide copy", linkCta: link("/get-involved", "Get involved") },
      { headline: "Fifth slide", image, subcopy: "Fifth slide copy", linkCta: link("/newsroom", "Read the news") },
    ],
    headlineStatement: [block("Reusable headline")], headlineStatementEs: [], headlineSupport: "Statement support",
    photoCarousel: Array.from({ length: 4 }, () => ({ ...image })),
    photoCardsSection: {
      heading: "Explore", intro: "More ways to explore",
      cards: ["Fallback photo card", "Membership Hub", "Donate"].map((title, i) =>
        ({ title, titleEs: "", image, linkCta: link(["/resources", "/membership-hub", "/donate"][i]) })),
    },
    marqueeOne: "Before highlight", marqueeOneEs: "Antes del destacado",
    highlightBlock: { heading: "Fixture highlight", body: "The highlight details", image, linkCta: { url: "/newsroom", label: "Watch the Film →", labelEs: "Ver la película →" } },
    marqueeTwo: "Before second headline",
    secondHeadline: { heading: [block("Second fixture headline")], support: "Heading support" },
    surfaceCardsSection: { heading: "More links", intro: "Explore the site",
      cards: ["sage", "white", "yellow"].map((surface, i) => ({
        title: "Surface card",
        body: "Some details",
        surface,
        ...(i === 0 && { linkCta: { url: "/resources", label: "Plain button", labelEs: "Botón simple" } }),
      })) },
    marqueeThree: "Before resources",
    resourcesHeading: "Featured resources", resourcesIntro: [richBlock, relativeBlock], featuredGuides: guides,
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
    membershipLockup: lockup("Membership"),
    existingMembersLockup: { ...lockup("Already a member?"), linkCta: link("mailto:members@example.com", "Email member support") },
    volunteerLockup: lockup("Volunteer"), donateLockup: lockup("Donate"),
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
  rebuildUs: {
    heroSlides: [{ headline: "Fixture Rebuild Us", subcopy: "The Rebuild Us introduction", image }],
    taglineMarquee: "Rebuild Us tagline", introHeadline: { heading: [block("Introduction")] },
    photoCarousel: [image, image, image], pillarsMarquee: "Pillars marquee",
    pillars: ["Advocate", "Support", "Connect"].map((heading) => ({ image, heading, body: "Pillar details" })),
    midImage: image, partnersHeadline: { heading: [block("Partners")] },
    partnersCarousel: { heading: "Our partners", intro: "Meet our partners", partners },
    partnersLockup: lockup("Partner with us"), testimonialsMarquee: "Testimonials marquee",
    testimonials: [{ quote: "A fixture quote", name: "Test speaker", image }],
    supportLockup: lockup("Support us"), policiesMarquee: "Policies marquee",
    policiesHeadline: { heading: [block("Policies")] },
    disclosuresLockup: lockup("Donor disclosures"), privacyLockup: lockup("Privacy"), bottomImage: image,
  },
  donate: {
    ...secondary("Fixture Donate"), introHeadline: { heading: [block("Give today")] },
    donateCards: { heading: "Choose where to give", intro: "Two ways to donate", cards: [
      { entity: "association", title: "Support the Association", note: "Association note", ctaLabel: "Give to the Association" },
      { entity: "rebuild-us", title: "Support Rebuild Us", note: "Rebuild Us note", ctaLabel: "Give to Rebuild Us" },
    ] },
    waysMarquee: "Ways to give", waysToGive: ["Check", "Wire", "Stocks", "Other"].map(lockup),
    midImage: image, closingHeadline: { heading: [block("Other ways to help")] },
    disclosuresLockup: lockup("Donor disclosures"), contactLockup: lockup("Contact us"),
  },
  utility: [
    ["/privacy", "Privacy Policy"], ["/rebuild-us/privacy", "Privacy Policy"],
    ["/terms", "Terms of Use"], ["/donor-policy", "Donor Policy & Disclosures"],
    ["/accessibility", "Accessibility"], ["/not-a-utility", "Not a utility"],
  ].map(([path, navigationLabel]) => ({
    slug: path.split("/").at(-1), path, navigationLabel, title: `${path.slice(1)} page title`, ...secondary(`Fixture ${path.slice(1)}`),
    ...(path === "/privacy" && { heroCta: link("/rebuild-us/privacy", "Rebuild Us Privacy Policy") }),
    ...(path === "/rebuild-us/privacy" && { heroCta: link("/privacy", "Association Privacy Policy") }),
    sections: [{ ...lockup("Legal section"), headingEs: null, bodyEs: [] }],
    contactHeading: "Contact us", contactBody: [block("Send us a note")], contactCta: link("mailto:contact@example.com"),
  })),
  articles: articles.reverse(), partners,
  guides,
  videos: [{ title: "Fallback video", titleEs: null, youtubeUrl: "https://www.youtube.com/watch?v=abcdefghijk" },
    { title: "Invalid video URL", youtubeUrl: "https://www.youtube.com" }],
  share: [{ slug: "fixture-pdf", title: "Fallback PDF", titleEs: " ", fileUrl: "https://example.com/share-en.pdf", fileUrlEs: null }],
};
