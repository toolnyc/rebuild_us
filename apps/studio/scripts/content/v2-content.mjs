// Staging copy from the approved Figma wireframes (section 49:15094).
// See docs/v2-copy-changes.md for normalizations and cutover placeholders.
const association = "Rebuild: The National Disaster Survivors Association";
const tagline = "We’re here for you Together we Rebuild";
const fundingTagline = "Funding Recovery for Survivor Relief Across the Country";
const link = (label, url) => ({ _type: "linkCta", label, url });
const ref = (_ref) => ({ _type: "reference", _ref });
const seo = (metaTitle, metaDescription) => ({ _type: "seo", metaTitle, metaDescription });
const array = (items) => items.map((item, index) => ({ ...item, _key: `item-${index + 1}` }));
const copy = (...items) => array(items.map((item) => {
  if (item?._type) return item;
  const [style, text] = Array.isArray(item) ? item : ["normal", item];
  const listItem = ["bullet", "number"].includes(style) ? style : undefined;
  return {
    _type: "block", style: listItem ? "normal" : style, markDefs: [],
    children: [{ _type: "span", _key: "text", text, marks: [] }],
    ...(listItem && { listItem, level: 1 }),
  };
}));
const headline = (heading, support) => ({
  _type: "headlineSection", heading: copy(heading), ...(support && { support }),
});
const lockup = (heading, body, headingSize, bodyScale, linkCta) => ({
  _type: "lockup48", heading, body: copy(...body), headingSize, bodyScale, ...(linkCta && { linkCta }),
});
const singleton = (_type, content) => ({ _id: _type, _type, ...content });

export function v2Content(photoAssets, placeholderId, existing = {}) {
  const image = (key) => {
    const photo = photoAssets[key];
    if (!photo) throw new Error(`Unknown V2 photo key: ${key}`);
    return { _type: "editorialImage", asset: ref(photo.assetId), alt: photo.alt };
  };
  const photos = (...keys) => array(keys.map(image));
  const form = (heading, subcopy, formSrc) => ({ _type: "formConfig", heading, subcopy, formSrc });
  const photoCard = (title, url, photo) => ({
    _type: "photoCard", title, image: image(photo), linkCta: link(title, url),
  });
  const surfaceCard = (title, body, surface, label, url) => ({
    _type: "surfaceCard", title, body, surface, linkCta: link(label, url),
  });
  const documents = [];
  const add = (type, content) => documents.push(singleton(type, content));

  // 01 Home (49:15095)
  add("homePage", {
    heroSlides: array([{
      _type: "heroSlide", headline: "When things fall apart, we come together.",
      subcopy: "Survivors demanding fully-funded recovery in Washington, D.C.", image: image("production-embrace"),
      linkCta: link("Watch the Film →", "/resources#videos"),
    }, ...["portrait-volunteer", "neighbors-helping", "pantry", "rebuild-work"].map((photo, index) => ({
      _type: "heroSlide", headline: `[PLACEHOLDER HEADLINE ${index + 2}]`,
      subcopy: `[PLACEHOLDER SUBCOPY ${index + 2}]`, image: image(photo),
      linkCta: link("Learn more →", "/get-involved"),
    }))]),
    headlineStatement: copy("Rebuild: The National Disaster Survivors Association is a national membership organization built by and for people who have lived through hurricanes, floods, wildfires, and tornadoes."), headlineSupport: "We connect survivors to community, tools, training, and hope, and we organize so every survivor gets a real shot at getting back on their feet. We know what it takes, because we've been there, and no survivor should have to go through it alone. When things fall apart, we come together. Join us.",
    photoCarousel: photos("production-fiona", "production-volunteers", "cleanup", "community-advocacy"),
    photoCardsSection: {
      heading: "Every survivor has a home at Rebuild", intro: "Whatever you need, we’ve probably got someone who’s been through it.",
      cards: array([
        photoCard("Resources", "/resources", "production-meeting"),
        photoCard("Get Involved", "/get-involved", "relief-supplies"),
        photoCard("Newsroom", "/newsroom", "community-gathering"),
      ]),
    },
    marqueeOne: "By Survivors, For Survivors",
    highlightBlock: {
      _type: "highlightBlock", heading: "Moving beyond traditional disaster relief",
      body: "We are leaders who have lived through a catastrophic climate disaster or love someone who has. We are disaster response professionals, community organizers, philanthropy experts, fundraising wizards, and fiscal oversight specialists dedicated to building a new disaster relief system ready to meet the climate reality of 2025 and beyond.\n\nWe understand that someday we are all going to experience a devastating climate disaster.\n\nWhether we survived Hurricane Katrina 20 years ago or the California Wildfires just months ago, we know that we are not victims; we are agents of change.\n\nOnly by coming together and bringing the expertise and power that each of us holds can we effectively respond to the disaster, rebuild from destruction, and reimagine a new future where we can all be safe and thrive.",
      image: image("portrait-organizer"),
    },
    marqueeTwo: "We’re Stronger Together",
    secondHeadline: headline("We come together to share wisdom, advocate for our interests, and build a national network with the strength in numbers to win a full recovery for every survivor.", "We know what it takes to get back on your feet, and we're here to help. Rebuild exists so that no survivor has to go through this alone."),
    surfaceCardsSection: {
      heading: "Get Involved",
      intro: "They can’t outmaneuver all of us. When we come together, we’re unstoppable.",
      cards: array([
        surfaceCard("Become a Member", "A national membership association built by and for survivors", "sage", "Join Rebuild", "/get-involved#membership"),
        surfaceCard("Become a Donor", "Give once or monthly to help fund our recovery efforts across the nation", "yellow", "Donate", "/donate"),
        surfaceCard("Become a Volunteer", "Get in on our rapid-response action and help survivors in need", "orange", "Volunteer", "/get-involved#volunteer"),
      ]),
    },
    marqueeThree: "Resources for Before and After Disaster Strikes",
    resourcesHeading: "Some want to profit off our worst day. We don’t let it stand",
    resourcesIntro: copy({
      _type: "block", style: "normal",
      markDefs: [{ _key: "resources-link", _type: "link", href: "/resources" }],
      children: [
        { _type: "span", _key: "before", text: "We offer an extensive list of resources for survivors at every stage of recovery. Check out our ", marks: [] },
        { _type: "span", _key: "link", text: "resources", marks: ["resources-link"] },
        { _type: "span", _key: "after", text: " page for more.", marks: [] },
      ],
    }),
    featuredGuides: array((existing.guideIds ?? []).map(ref)),
    midImage: image("production-training"),
    seo: seo(association, "A national membership organization built by and for disaster survivors."),
  });

  // 03 Membership Hub (49:15152)
  add("membershipHubPage", {
    heroHeadline: "Membership Hub", heroSubcopy: "Update your membership, email communications, and recurring donations.", taglineMarquee: tagline,
    cardsHeading: "Update Your Membership",
    hubCards: array([
      { title: "Manage your Rebuild membership", url: "https://act.rebuild.us/" },
      { title: "Update your email communications preferences", url: "https://act.rebuild.us/" },
      { title: "Manage your recurring donations and gifting", url: "https://donorportal.org/" },
    ].map((card) => ({ _type: "hubCard", icon: { _type: "image", asset: ref(placeholderId) }, ...card }))),
    bottomImage: image("community-gathering"),
    seo: seo("Membership Hub", "Manage your Rebuild membership, communications preferences, and recurring gifts."),
  });

  // 04 Get Involved (49:15197)
  add("getInvolvedPage", {
    topImage: image("production-volunteers"), taglineMarquee: tagline,
    heroHeadline: "Get Involved", heroSubcopy: "Stay up to date on our recovery work. See below for our latest articles, updates, and press releases.",
    jumpCards: { heading: "Learn more about getting involved at any level", intro: "They can’t outmaneuver all of us. When we come together, we’re unstoppable.", cards: array([
      photoCard("Membership", "#membership", "production-training"),
      photoCard("Volunteer", "#volunteer", "portrait-volunteer"),
      photoCard("Donate", "#donate", "relief-supplies"),
    ]) },
    membershipMarquee: "Become a Member",
    membershipLockup: lockup("Membership", [["h3", "Becoming a REBUILD member means joining a national community of people who refuse to wait for the next disaster to act. Members get a say in our legislative priorities and early access to campaigns, trainings and events. You’ll also get regular updates on extreme weather and recovery efforts where you live."],"Membership connects you to your local chapter, so you can organize alongside neighbors before, during and after a crisis. It’s how we build the power to change policy and get communities back on their feet faster."], "h2", "lead"),
    membershipForm: form("Sign up to become a member of Rebuild", "Your membership includes benefits and member-only perks. Sign up for more information and updates from Rebuild.", existing.getInvolvedFormSrc || "https://act.rebuild.us/web/embed"),
    volunteerMarquee: "Volunteer With Rebuild",
    volunteerLockup: lockup("Volunteer", [["h3", "When disaster hits, recovery depends on people who show up. REBUILD volunteers do everything from on-the-ground relief and supply drives to phone banking for climate-resilience legislation and reporting local weather conditions."],"Whether you have an hour a month or can deploy after a storm, there’s a role that fits your skills and schedule.","Sign up and we’ll match you with opportunities through your local chapter."], "h2", "lead"),
    volunteerForm: form("Sign up for our newsletter to be notified about volunteering opportunities in your area", "Sign-up to receive emails and texts from REBUILD.US to get real-time updates to support families across the United States living through catastrophic climate disasters.", existing.getInvolvedFormSrc || "https://act.rebuild.us/web/embed"),
    donateMarquee: "Donate to Rebuild",
    donateLockup: lockup("Donate", [["h3", "Your donation goes where it’s needed most: to the local organizers leading relief and rebuilding in their own communities."],"We get funds directly to people on the ground who know what their neighbors need, from emergency supplies to long-term recovery. Donations also support our fight for policies that make communities safer before the next disaster.","Give once or become a monthly supporter to help us respond faster every time."], "h2", "lead", link("Donate →", "/donate")),
    donateImage: image("production-fiona"),
    seo: seo("Get Involved", "Join Rebuild, volunteer with survivors, or support disaster recovery with a donation."),
  });

  // 05 Newsroom (49:15161), 06 News Archive (49:15383)
  add("newsroomPage", {
    heroHeadline: "Newsroom", heroSubcopy: "Stay up to date on our recovery work. See below for our latest articles, updates, and press releases.", taglineMarquee: tagline,
    latestHeading: "The Latest from Rebuild", pressHeading: "Press", latestArchiveCtaLabel: "See more articles →",
    archiveHeroHeadline: "News Archive", archiveHeroSubcopy: "Our full news archive.", archiveHeading: "The Latest from Rebuild",
    backToNewsroomLabel: "← Back to the Newsroom",
    bottomImage: image("community-advocacy"),
    seo: seo("Newsroom", "Read recent Rebuild reports, updates, and press coverage."),
    archiveSeo: seo("News Archive", "Browse the complete archive of articles and updates from Rebuild."),
  });

  // 07 Rebuild Us (49:15216)
  add("rebuildUsPage", {
    heroSlides: array([{
      _type: "heroSlide", headline: "REBUILD US directs millions of dollars to the most effective local organizations on the ground in areas hit by climate disasters", subcopy: "We move money to experienced local leaders and organizations to immediately help people in need while working in communities to recover fully and build solutions for a better future.",
      image: image("portrait-volunteer"),
    }]),
    taglineMarquee: fundingTagline,
    introHeadline: headline("Funding organizations for survivor recovery", "REBUILD US provides financial support for local organizations on the ground, providing resources and recovery for survivors across the country."),
    photoCarousel: photos("production-embrace", "neighbors-helping", "production-meeting", "pantry"),
    pillarsMarquee: "What We Do",
    pillars: array([
      { _type: "imageText", heading: "Respond", body: "REBUILD delivers money to vetted frontline organizations within 48 hours or less, supercharging rapid-response donations for community care and relief. We eliminate bureaucracy: efficient systems and relationships are pre-built, ready to respond to disasters no matter where and when they hit. Immediate care and relief funding is distributed, including for food and water, cash assistance, mutual aid, and cleanup brigades.", image: image("production-volunteers") },
      { _type: "imageText", heading: "Rebuild", body: "REBUILD funds local operations that carry out immediate relief, recovery, and local organizing to impact the decisions that determine how local communities are rebuilt. REBUILD earmarks 30% of all funds raised for long-term recovery and rebuilding. Organizations we support protect their communities from land speculation and displacement, securing recovery funds from the federal and state are distributed, and making sure families are not taken advantage of by insurance companies or others who profit during disasters.", image: image("rebuild-work") },
      { _type: "imageText", heading: "Reimagine", body: "REBUILD invests in strategies to reimagine and shape a better future, not just rebuild what was. Communities know what they need best; that’s why we support organizing and campaigns to address sustainable housing, climate resilience, local jobs, energy solutions, and a strong democracy. 30% of all funds raised go to organizations on the ground for the long term as they build a better future for all.", image: image("portrait-rebuilding") },
    ]),
    midImage: image("production-fiona"),
    partnersHeadline: headline("Rebuild is already on the ground in 33 states, with the help of our Rebuild Ready Network of organizing partners", "Rebuild Ready groups are the trusted local organizations we move money to within 48 hours after disaster strikes. The network is densest where disasters hit hardest: across the Southeast, the Gulf, Texas, and California."),
    partnersCarousel: {
      heading: "Selected organizing partners", intro: "We’re able to provide rapid recovery essentials through our extensive network of affiliated organizing partners.",
      partners: array(Array.from({ length: 9 }, (_, i) => ref(`seed-partner-${i + 1}`))),
    },
    partnersLockup: lockup("Join our network", ["Is your organization interested in working with Rebuild? Contact inquiry@rebuild.us for more information."], "h2", "lead", link("Get in touch →", "mailto:inquiry@rebuild.us")),
    testimonialsMarquee: "Backed by the Best",
    testimonials: array([{
      _type: "testimonial", quote: "“When Hurricane Helene struck western North Carolina, our ability to resource teams of community volunteers distributing water and supplies to remote and rural areas was life saving – and having funds dedicated for the long run has allowed us to ensure millions of federal rebuilding dollars are invested to protect our communities from land speculation and displacement.”",
      name: "Todd Zimmer", role: "Co-Executive Director", organization: "Down Home North Carolina",
    }]),
    supportLockup: lockup("Support our mission", ["Interested in funding our mission? Contact us at info@rebuild.us for more information."], "h2", "lead", link("Get in touch →", "mailto:info@rebuild.us")),
    policiesMarquee: "Together We Rebuild",
    policiesHeadline: headline("Disasters have changed. They are more frequent, intense, and severe. Our relief system must change to meet the moment.", "Let’s Rebuild."),
    disclosuresLockup: lockup("Donor Disclosures", ["Rebuild Us is a 501(c)(3) charitable organization. Donations are tax-deductible to the extent allowed by law. [CONFIRM: tax status] When you support REBUILD US, you are building towards a future of recovery funds for the growing number of disaster survivors across the country. Read our full Donor Policy & Disclosures documentation below.","[CONFIRM: single donor policy]"], "h3", "lead", link("Rebuild Us Donor Policy & Disclosures →", "/donor-policy")),
    privacyLockup: lockup("Privacy Policy", ["Read our full Privacy Policy documentation below."], "h3", "lead", link("Rebuild Us Privacy Policy →", "/rebuild-us/privacy")),
    bottomImage: image("cleanup"),
    seo: seo("Rebuild Us", "Learn how Rebuild Us supports local organizations leading disaster relief and recovery."),
  });

  // 08 Donate (49:15244)
  add("donatePage", {
    heroHeadline: "Donate", heroSubcopy: "Help us work towards our mission to support disaster survivor recovery.", taglineMarquee: fundingTagline,
    introHeadline: headline("When you donate to Rebuild, you choose where your donation goes.", "Rebuild: The National Disaster Survivors Association is our 501(c)(4) that focuses on bringing survivors together towards recovery through community organizing and resources. See our homepage for more information about the Association.\n\nRebuild Us is our 501(c)(3) [CONFIRM: tax status] that directs funding towards partner organizations who are on the ground, doing recovery work in the field. See our Rebuild Us page for more information about the Fund."),
    donateCards: {
      intro: "Select which organization you’d like to contribute to for recurring or one-time donations.",
      cards: array([
        { _type: "donateCard", entity: "association", title: "Donate to Rebuild: The National Disaster Survivors Association", note: "Our 501(c)(4) social welfare organization. Your donations are non-tax-deductible.", ctaLabel: "Donate to Rebuild: The National Disaster Survivors Association" },
        { _type: "donateCard", entity: "rebuild-us", title: "Donate to Rebuild Us", note: "Our 501(c)(3) charitable organization. Your donations are tax-deductible to the extent allowed by law. [CONFIRM: tax status]", ctaLabel: "Donate to Rebuild Us" },
      ]),
    },
    waysMarquee: "More Ways To Give",
    waysToGive: array([
      lockup("By Check", ["Due to the rapid response nature of our work, please ensure checks are delivered overnight or within two business days, including a tracking number.","Mail your check to:","Organizing Resilience","[BANK DETAILS: entered in Sanity at cutover]","IMPORTANT: Please note which entity you would like to contribute to in the memo line, either “Rebuild: The National Disaster Survivors Association” or “Rebuild Us.”"], "h3", "body"),
      lockup("By Wire or ACH", ["For contributions via domestic U.S. wire and ACH transfers, please use the following instructions:","Receiving Bank:","Amalgamated Bank","[BANK DETAILS: entered in Sanity at cutover]","IMPORTANT: Please note which entity you would like to contribute to in the accompanying instructions, either “Rebuild: The National Disaster Survivors Association” or “Rebuild Us.”"], "h3", "body"),
      lockup("By Securities Transfer", ["If you are making a securities contribution, our brokerage instructions are:","Pershing, LLC","Assets Under Movement","[BANK DETAILS: entered in Sanity at cutover]","IMPORTANT: Please note which entity you would like to contribute to in the memo or special instructions, either “Rebuild: The National Disaster Survivors Association” or “Rebuild Us.”"], "h3", "body"),
      lockup("By Grant from a Donor-advised Fund or Private Foundation", ["Assets Under Movement","Please note our mailing address:","[BANK DETAILS: entered in Sanity at cutover]"], "h3", "body"),
    ]),
    midImage: image("production-fiona"),
    closingHeadline: headline("Disasters have changed. They are more frequent, intense, and severe. Our relief system must change to meet the moment.", "Let’s Rebuild."),
    disclosuresLockup: lockup("Donor Disclosures", ["When you support Rebuild, you are building towards a future of recovery funds for the growing number of disaster survivors across the country. Read our full Donor Policy & Disclosures documentation at the link below."], "h3", "lead", link("Donor Policy & Disclosures →", "/donor-policy")),
    contactLockup: lockup("Contact Us", ["Please contact us with any questions regarding other forms of contributions, including stock certificates at info@rebuild.us."], "h3", "lead"),
    bottomImage: image("neighbors-helping"),
    seo: seo("Donate", "Choose which Rebuild organization to support and learn about other ways to give."),
  });

  documents.push(...utilityPages(image), ...newsArticles(image), ...partners(placeholderId));

  return {
    documents,
    announcement: {
      showAnnouncement: true,
      announcementText: "Supporting survivors of Hurricane Isaias in Florida with clean up, resources, and hope!",
      announcementCtaLabel: "Learn more →",
      announcementDestination: "/newsroom",
    },
    settings: {
      currentlyWatching: array([{"_type":"watchingItem","text":"Hurricane Isaias (FL, CA, LA, TX),"},{"_type":"watchingItem","text":"El Niño Storm Paths (LA, AK),"},{"_type":"watchingItem","text":"Altadena Fires Aftermath (CA),"}]),
      watchingLabel: "Currently watching →",
      defaultSignupHeading: "Stay up to date", defaultSignupSubcopy: "Sign-up to receive emails and texts from REBUILD.US to get real-time updates to support families across the United States living through catastrophic climate disasters.",
      navRebuildUs: "Rebuild Us Fund", footerAssociation: association, footerRebuildUs: "Rebuild Us Fund",
      footerRebuildUsHome: "Rebuild Us Fund", footerFundPrivacy: "RUF Privacy Policy", footerFundDonor: "RUF Donor Disclosures",
      footerGetInvolved: "Help us rebuild", footerCopyright: "© Organizing Resilience, 2026.",
      footerLegalDisclosure: copy("Rebuild: The National Disaster Survivors Association is a 501(c)(4) social welfare organization. Contributions are not tax-deductible. Rebuild Us is a 501(c)(3) charitable organization (EIN XX-XXXXXXX). Contributions are tax-deductible to the extent allowed by law. [CONFIRM: tax status]"),
      guidesDisasterTipsheets: "Disaster Tipsheets", guidesFema: "FEMA & Government Programs", guidesSurvivors: "For Survivors & Our Communities", guidesInsurance: "Insurance",
    },
    // 02 Resources (49:15113): imported content takes precedence.
    resources: {
      title: "Resources", heroHeadline: "Resources", heroSubcopy: "We know that facing a disaster — or even preparing for one — can feel overwhelming. Our resource guides are a starting point to help make the process easier.",
      taglineMarquee: tagline, bottomImage: image("production-training"),
      signupHeading: "We’ll be building out our set of exclusive member benefits, discounts, and resources in the coming months.", signupSubcopy: "Sign up today to get updates on our growing list of member benefits – and weigh in on what you and your community need to get back on your feet!", newsletterFinePrint: "Opt in to mobile messages from REBUILD.US. Message and data rates may apply. Reply STOP to unsubscribe.",
      seo: seo("Resources", "Guides and videos to help disaster survivors prepare, respond, and recover."),
    },
  };
}

const section = (heading, ...body) => ({ _type: "utilitySection", heading, body: copy(...body) });
function utilityPages(image) {
  const make = (slug, title, heroSubcopy, intro, sections, seoDescription, photo, options = {}) => ({
    _id: `utility-${options.parent ? `${options.parent}-` : ""}${slug}`,
    _type: "utilityPage", slug: { _type: "slug", current: slug },
    navigationLabel: title, title, heroSubcopy, taglineMarquee: tagline, ...options,
    intro, sections: array(sections),
    contactHeading: "Contact Us", contactBody: copy("Questions or requests about this policy or your information can be sent to info@rebuild.us."),
    bottomImage: image(photo),
    seo: seo(options.parent ? `Rebuild Us ${title}` : title, seoDescription),
  });

  // 09/10 Privacy (49:15284, 49:15305): the policies have identical bodies.
  const privacyIntro = copy("Effective date: November 12, 2026.", "REBUILD is made up of two affiliated nonprofit organizations: [C3 LEGAL NAME], a 501(c)(3) charitable organization (EIN [C3 EIN]), and [C4 LEGAL NAME], a 501(c)(4) social welfare organization (EIN [C4 EIN]) (together, \"REBUILD,\" \"we,\" \"us\"). This Privacy Policy applies to both, and explains what information we collect through rebuild.us, our member portal, our email and text programs, and our events, and how we use and protect it. Which organization receives your information depends on the form you use — for example, the organization you donate to receives your donation information.");
  const privacySections = [
    section("Information We Collect", ["h3","Information you give us:"], ["bullet","Donations: name, email, mailing address, phone, gift amount and frequency, employer (for matching gifts), and dedication/tribute details. Payment card or bank details are entered directly with our payment processor and are not stored by REBUILD."], ["bullet","Membership and chapters: name, contact details, ZIP code, chapter, skills and availability, and volunteer interests."], ["bullet","Events: RSVPs, attendance, and accessibility or accommodation requests you choose to share."], ["bullet","Advocacy: information you submit when you sign petitions, send letters to officials, or take other actions (which may be delivered to the officials you contact)."], ["bullet","Weather and community reports: reports, photos, location details, and descriptions you submit about local conditions or damage."], ["bullet","Applications for funds: information local organizers provide when applying for or reporting on grants."], ["bullet","Communications: messages you send us."], ["h3","Information collected automatically:"], ["bullet","IP address, browser and device type, pages visited, referring site, and approximate location derived from IP, collected through cookies and similar technologies (see \"Cookies\" below)."], ["h3","Information from others:"], ["bullet","Matching-gift and payment platforms, partner organizations you authorize to share with us, and publicly available sources (e.g. to verify a mailing address)."]),
    section("How We Use Information", ["bullet","Process donations, send receipts, and meet tax and charitable-reporting obligations"], ["bullet","Run memberships, chapters, volunteer programs, and events"], ["bullet","Send emails and (if you opt in) text messages about our work, emergencies, actions, and fundraising"], ["bullet","Publish and verify weather and community-condition information"], ["bullet","Review grant applications and distribute funds to local organizers"], ["bullet","Deliver advocacy actions you take to the officials you choose"], ["bullet","Understand how our site is used and improve it"], ["bullet","Prevent fraud, secure our systems, and comply with law"]),
    section("How We Share Information", "We do not sell or rent your personal information, and we do not trade donor lists with other organizations. We share information only:", ["bullet","With service providers who work on our behalf under contract, including Fundraise Up and its payment processors (donations), Action Network (email and advocacy), Solidarity Tech (membership, volunteers, events, and texting), and our website host and analytics providers."], ["bullet","With elected officials or agencies when you take an advocacy action addressed to them."], ["bullet","With local organizers and partner groups when needed to coordinate volunteers or relief in your area — limited to what's needed for that purpose."], ["bullet","When required by law, to protect rights and safety, or in connection with a merger or transfer of our assets."], ["bullet","Publicly, only if you agree — for example, a donor wall name or a weather report you choose to publish."], ["h3","Between our affiliated organizations"], "[C3 LEGAL NAME] and [C4 LEGAL NAME] may share information with each other to coordinate our programs and communications, consistent with this policy and applicable tax rules.", "Text messaging: Mobile numbers and SMS opt-in consent will not be shared with third parties or affiliates for their marketing purposes."),
    section("Cookies & Analytics", "We use cookies that are necessary for the site and donation forms to work, and analytics cookies to understand site usage. You can decline non-essential cookies through our cookie banner or your browser settings. We honor Global Privacy Control (GPC) signals as an opt-out of any targeted advertising or sharing that some state laws treat as a \"sale.\""),
    section("Your Choices", ["bullet","Email: click \"unsubscribe\" in any email."], ["bullet","Text: reply STOP to any message."], ["bullet","Mail and phone: contact us at [PRIVACY EMAIL]."], ["bullet","Cookies: use the cookie banner or your browser settings."]),
    section("Your Privacy Rights", "Depending on where you live, you may have the right to access, correct, delete, or receive a copy of your personal information, and to opt out of targeted advertising, sale, or profiling. To make a request, email [PRIVACY EMAIL] or write to us at [MAILING ADDRESS]. We'll verify your request and respond within the time required by law (generally 45 days). You may use an authorized agent. If we deny your request, you may appeal by replying to our decision with \"Appeal\" in the subject line. We will not discriminate against you for exercising your rights.", "We keep donation records as long as needed for tax, audit, and legal purposes (generally at least seven years), and other information only as long as it's useful for the purpose it was collected."),
    section("Security", "We use reasonable administrative, technical, and physical safeguards, and payment information is processed by PCI-compliant providers. No system is completely secure, so we can't guarantee absolute security."),
    section("Children", "Our site is not directed to children under 13, and we don't knowingly collect their personal information. If you believe a child has given us information, contact us and we'll delete it."),
    section("International Visitors", "We're based in the United States and your information will be processed here."),
    section("Changes", "We'll post any changes here and update the effective date. If changes are significant, we'll provide more prominent notice."),
  ];
  return [
    make("privacy", "Privacy Policy", "This policy applies to Rebuild: The National Disaster Survivors Association, a 501(c)(4) organization.\n\nFor Rebuild Us, click here or the button on the right, to navigate to the Rebuild Us 501(c)(3) Privacy Policy.", privacyIntro, privacySections,
      "Read the privacy policy for Rebuild: The National Disaster Survivors Association.", "production-meeting",
      { heroCta: link("Rebuild Us Privacy Policy →", "/rebuild-us/privacy") }),
    make("privacy", "Privacy Policy", "This policy applies to Rebuild Us, a 501(c)(3) organization.\n\nFor Rebuild: The National Disaster Survivors Association, click here or the button on the right, to navigate to the Association 501(c)(4) Privacy Policy.", privacyIntro, privacySections,
      "Read the privacy policy that applies to Rebuild Us.", "production-training",
      { parent: "rebuild-us", heroCta: link("Rebuild Association Privacy Policy →", "/privacy") }),
    // 11 Terms (49:15327)
    make("terms", "Terms of Use", "Description text goes here.", copy("Effective date: November 12, 2026.", "These Terms of Use govern your use of rebuild.us, the REBUILD member portal, and related online services (the \"Services\") operated by [LEGAL NAME]. By using the Services, you agree to these Terms and our Privacy Policy."), [
    section("Using The Services", "You must be at least 13 to use the Services, and at least 18 (or have a parent's permission) to create a member account or volunteer. You agree to give accurate information and to keep your login secure. You're responsible for activity on your account."),
    section("Membership & Chapters", "Membership and chapter participation are subject to REBUILD's community guidelines and code of conduct [link]. We may suspend or end membership or portal access for violations, harassment, safety concerns, or misuse of funds or resources."),
    section("Volunteering & Events", "Volunteer and event activities, especially disaster-response work, carry physical risk. Before taking part in field activities, you may be asked to sign a separate volunteer waiver and release. Follow all safety instructions and official emergency directions. Nothing on the Services creates an employment relationship."),
    section("Content You Submit", "When you submit weather or damage reports, photos, stories, comments, or other content, you confirm you have the right to share it and grant REBUILD a non-exclusive, royalty-free, worldwide license to use, edit, display, and share it in connection with our mission. Don't submit content that is false, misleading, unlawful, harassing, or that reveals someone else's private information without consent. We may moderate or remove content at our discretion."),
    section("Prohibited Uses", "Don't: interfere with or disrupt the Services; attempt to access accounts or data without permission; scrape or harvest member or donor data; use the Services to send spam or solicit for other organizations; impersonate REBUILD or anyone else; or use the Services for any unlawful purpose."),
    section("Our Content & Marks", "The REBUILD name, logo, and site content are owned by or licensed to [LEGAL NAME]. Chapters and members may use REBUILD marks only according to our brand guidelines. Other uses require written permission."),
    section("Third-party Services and Links", "Some features are provided by third parties (such as Fundraise Up, Action Network, and Solidarity Tech) and are subject to their own terms. We aren't responsible for third-party sites we link to."),
    section("Disclaimers", "THE SERVICES ARE PROVIDED \"AS IS\" AND \"AS AVAILABLE,\" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING WARRANTIES OF ACCURACY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT."),
    section("Limitation of Liability", "TO THE FULLEST EXTENT PERMITTED BY LAW, [LEGAL NAME], ITS DIRECTORS, OFFICERS, STAFF, AND VOLUNTEERS WILL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES ARISING FROM YOUR USE OF THE SERVICES, INCLUDING RELIANCE ON WEATHER OR EMERGENCY INFORMATION."),
    section("Indemnity", "You agree to indemnify REBUILD against claims arising from content you submit or your violation of these Terms."),
    section("Governing Law", "These Terms are governed by the laws of [STATE OF INCORPORATION], without regard to conflict-of-law rules. Disputes will be heard in the state or federal courts located in [COUNTY, STATE]."),
    section("SMS Program Terms", ["bullet","Program: REBUILD Alerts & Updates, operated by [LEGAL NAME]."], ["bullet","What you'll receive: By opting in, you agree to receive recurring automated text messages from REBUILD at the number you provide, including emergency and weather alerts, volunteer and event updates, chapter news, calls to action, and fundraising appeals. Consent is not a condition of donating, joining, or volunteering."], ["bullet","Frequency: Message frequency varies. Expect up to 8 messages per month, with more during active disasters."], ["bullet","Cost: Message and data rates may apply."], ["bullet","Opting out: Reply STOP to any message to unsubscribe. You'll get one confirmation message and no further texts unless you opt in again."], ["bullet","Help: Reply HELP for help, or contact info@rebuild.us."], ["bullet","Carriers: Carriers are not liable for delayed or undelivered messages. Texts are not a guaranteed emergency warning system — always follow official alerts."], ["bullet","Privacy: See our Privacy Policy. Mobile numbers and SMS opt-in consent will not be shared with third parties or affiliates for their marketing purposes."]),
    section("Weather & Emergency Information", "REBUILD shares weather information, community reports, and preparedness resources to help neighbors stay informed. This information is provided for general awareness only.", ["bullet","It is not an official warning. REBUILD is not a government agency or the National Weather Service. Always follow official alerts and instructions from the National Weather Service, FEMA, and your state and local emergency management officials."], ["bullet","In an emergency, call 911. Do not use REBUILD's website, email, portal, or text line to request emergency help."], ["bullet","Community reports are unverified. Reports and photos submitted by members and the public may be incomplete, outdated, or inaccurate. We may review or moderate them, but we can't guarantee their accuracy."], ["bullet","Conditions change quickly. Information may not reflect current conditions in your area."], ["bullet","Use your judgment. Decisions about evacuation, travel, and safety are yours. REBUILD is not responsible for actions taken based on information on our Services."], ["bullet","Official sources: weather.gov · ready.gov · your local emergency management office."]),
    section("Changes", "We may update these Terms and will post the new effective date here. Continued use means you accept the changes."),
    ], "Review the terms for using Rebuild’s website, communications, and related services.", "community-gathering"),
    // 12 Donor Policy & Disclosures (49:15352)
    make("donor-policy", "Donor Policy & Disclosures", "Description text goes here.", copy("Effective date: [EFFECTIVE DATE]", "Thank you for supporting REBUILD. This policy explains how gifts are processed, used, and acknowledged."), [
    section("Tax Status", "REBUILD has two affiliated organizations. Every donation form must clearly say which one the gift goes to.", "[C3 LEGAL NAME] is a tax-exempt organization under Section 501(c)(3) of the Internal Revenue Code (EIN [C3 EIN]). Contributions are tax-deductible to the extent allowed by law. No goods or services are provided in exchange for your gift unless otherwise stated. Gifts to [C3 LEGAL NAME] support disaster relief, preparedness, weather reporting, education, and grants to local organizers, and are not used for partisan political activity.", "[C4 LEGAL NAME] is a social welfare organization under Section 501(c)(4) of the Internal Revenue Code (EIN [C4 EIN]). Contributions to [C4 LEGAL NAME] are not tax-deductible as charitable contributions for federal income tax purposes. Gifts to [C4 LEGAL NAME] support legislative advocacy and related organizing."),
    section("How We Process Gifts", "Online donations are processed securely by Fundraise Up and its payment partners. REBUILD does not store your full card or bank details. A receipt is emailed to you after each gift; recurring donors also receive an annual giving summary."),
    section("Recurring Gifts", "Monthly or annual gifts continue until you cancel. You can change or cancel anytime through the link in your receipt email, your donor portal, or by contacting inquiries@rebuild.us. Changes made at least 3 business days before the next charge take effect for that charge."),
    section("Refunds", "If you made an error in your donation, contact us at [GENERAL EMAIL] within 30 days and we'll work with you to correct or refund it. Refunds after 30 days, or after funds have been granted out, are at REBUILD's discretion. A refunded gift is no longer tax-deductible, and we'll issue a corrected receipt."),
    section("How Funds Are Used", "Gifts support REBUILD's mission, including disaster preparedness and relief, local chapters, community weather reporting, advocacy, and grants to local organizers. Unless you designate a gift, we direct it where it's most needed.", ["h3","Designated gifts"], "If you give to a specific campaign, disaster, or region, we'll use your gift for that purpose. If a designated campaign is fully funded, ends, or can no longer be carried out, REBUILD may redirect the gift to the most closely related purpose.", ["h3","Grants to local organizers"], "REBUILD makes grants to local groups and organizers. REBUILD retains full discretion and control over all grant decisions, reviews applications against published criteria, and requires recipients to report on how funds were used. Donors cannot earmark a gift for a specific individual."),
    section("Matching Gifts & Tributes", "Enter your employer during checkout to check for a match. Tribute and memorial gifts can include a notification to a person you name."),
    section("Donor Privacy", "We never sell, rent, or trade donor information. See our Privacy Policy. Donor names are published only with your consent."),
    section("Financial Transparency", "Our most recent IRS Form 990 and annual report are available at [link] or by request to [GENERAL EMAIL]."),
    section("State Charitable Solicitation Disclosures", "[LEGAL NAME] is a [TAX STATUS] nonprofit organization. Our mailing address is [MAILING ADDRESS]. Many states require charitable organizations to register before soliciting contributions and to disclose that information to donors. A copy of our most recent financial report is available on request at [GENERAL EMAIL] or the address above. Registration with a state agency does not constitute or imply endorsement, approval, or recommendation of REBUILD by that state.", "New York: A copy of the latest annual report may be obtained from the organization or from the Office of the Attorney General by writing to the Charities Bureau, 28 Liberty Street, New York, NY 10005.", "[STATE]: [Insert state-required disclosure text and registration number, if any.]", "[STATE]: [Repeat for each registered state.]"),
    ], "Learn how the Rebuild organizations handle gifts, receipts, donor privacy, and disclosures.", "relief-supplies"),
    // 13 Accessibility (49:15372)
    make("accessibility", "Accessibility Statement", "Description text goes here.", copy("REBUILD is committed to making our website and member portal usable by everyone, including people with disabilities — especially in emergencies, when access to information matters most.", "Our standard. We aim to conform to the Web Content Accessibility Guidelines (WCAG) 2.2, Level AA. We test with keyboard navigation and screen readers and review new content and features before launch.", "Third-party tools. Some features — donation forms, event sign-ups, and email or text tools — are provided by partners. We choose partners with accessibility commitments and report issues we find, but we don't fully control their interfaces.", "Known limitations. [List any, e.g. older PDF reports, embedded maps.] We're working to fix these.", "Tell us about a barrier. If you have trouble accessing anything, email [GENERAL EMAIL] or call [PHONE]. Tell us the page and the problem, and we'll aim to respond within 2 business days and provide the information in another format if needed.", "Last reviewed: [EFFECTIVE DATE]",
      { _type: "imagePair", leftImage: image("production-training"), rightImage: image("production-meeting") },
      image("neighbors-helping")), [],
      "Read Rebuild’s accessibility commitment and learn how to report barriers.", "production-embrace",
      { navigationLabel: "Accessibility" }),
  ];
}

// 05/06/06.1 Newsroom, archive, and story (49:15161, 49:15383, 49:15419).
function newsArticles(image) {
  const latest = [
    ["Relief for Storm Survivors in Gary, IN", "Report", "2026-11-02", "When the storm passed, the sirens stopped and the TV crews left. That’s when the real work in Gary began."],
    ["Resources for Survivors in Central Texas", "Article", "2026-10-19", "A starting point for people in Central Texas looking for disaster recovery resources."],
    ["Delegations of Survivors in Washington, D.C. Demanding Recovery Funding", "Press Release", "2026-10-05", "Survivors bring their recovery priorities directly to federal lawmakers."],
    ["REBUILD Launches Five New Local Chapters Across the Gulf Coast", "Rebuild In Action", "2026-09-21", "Local chapters give neighbors a way to organize for recovery before and after a disaster."],
    ["Why We Fund Local Organizers Instead of Big Relief Contractors", "Article", "2026-09-07", "How directing relief funds to local organizers can help recovery reach the people who need it."],
    ["Hurricane Season Recap: What Our Community Weather Reports Caught First", "Report", "2026-08-24", "Why reports from people on the ground matter during hurricane season."],
    ["Winter Storm Prep Guide: Checklists From People Who’ve Been Through It", "Guide", "2026-08-10", "Make a winter storm plan for staying warm, keeping supplies handy, and checking on neighbors."],
    ["The Water Came Up in Twenty Minutes: A Survivor’s Story From Vermont", "Survivor Stories", "2026-07-27", "A survivor’s perspective on how quickly flood conditions can change."],
    ["Heat is a Disaster Too: Tracking Extreme Heat in Underserved Neighborhoods", "Article", "2026-07-13", "Explore how neighbors can track extreme heat and share practical ways to stay safe."],
    ["Preparing a Neighborhood for Flood Season", "Guide", "2026-06-29", "A practical checklist for sharing local alerts and helping neighbors prepare for flooding."],
    ["Putting Recovery Resources in Reach", "Article", "2026-06-15", "How local organizers can help neighbors find and use disaster recovery resources."],
    ["Making a Family Communication Plan", "Guide", "2026-06-01", "Decide how your household will stay in touch if a disaster disrupts phone or internet service."],
  ];
  // The newsroom and archive also render the closing image, so do not use its key here.
  const latestPhotos = [
    "cleanup", "production-training", "portrait-organizer",
    "production-embrace", "production-fiona", "portrait-rebuilding",
    "rebuild-work", "neighbors-helping", "production-meeting",
    "portrait-volunteer", "pantry", "relief-supplies",
  ];
  const press = [
    ["US disaster survivors still await at least $10bn in federal aid: ‘It’s devastating’", "The Guardian", "https://www.theguardian.com/us-news"],
    ["Texas flood victims go to U.S. Capitol seeking more flood relief", "Texas Public Radio |TPR", "https://www.tpr.org/"],
    ["Disaster Survivors Still Waiting for Billions From Trump Admin", "The New Republic", "https://newrepublic.com/"],
    ["Disaster Preparedness and the People Leading Local Recovery", "Public media coverage", "https://www.pbs.org/newshour/"],
    ["How Communities Rebuild After Flooding", "National news coverage", "https://apnews.com/hub/floods"],
    ["Community Responses to Extreme Weather", "Climate coverage", "https://www.npr.org/sections/climate/"],
  ];
  const storyBody = copy(
    "When a hurricane tears through a town or a river jumps its banks, the first people on the scene are almost never wearing a contractor's logo. They're neighbors. The woman who runs the church pantry. The guy with a chainsaw and a truck. The tenant organizer who already has a group text with half the building. By the time the big relief operations arrive, those people have been working for days.",
    "At REBUILD, we made a deliberate choice: when we move money after a disaster, we move it to local organizers first. Not to national contractors, not to layers of subcontractors, and not to whoever submits the slickest bid. Here's why.",
    { _type: "imagePair",
      leftImage: image("production-volunteers"),
      rightImage: image("production-fiona"),
    },
    ["h2","The relief economy wasn't built for the people it serves"],
    "Most large-scale disaster recovery runs through a familiar pipeline. Big contracts are awarded to national firms. Those firms subcontract the work, sometimes several layers deep, and every layer takes a cut. By the time a dollar reaches an actual roof, a meal, or a family's rent, a large share of it has been spent on overhead, management, and margin.",
    "That model can move heavy equipment and manage logistics at scale, and there are moments when that matters. But it was designed around procurement rules and liability, not around the people living through the worst weeks of their lives. It tends to be slow to start, quick to leave, and hard to hold accountable when something goes wrong.",
    ["h2","Local organizers already know where the need is"],
    "A contractor arriving from out of state has to learn a place from scratch: which streets flood first, which apartment buildings have elderly residents on upper floors, which families won't open the door to an official but will talk to someone from their congregation.",
    "Local organizers already know. They have the relationships, the language, and the trust. They know who was struggling before the storm and who will be left out of the official count. That knowledge can't be bought in an emergency, and it's often the difference between help that lands and help that misses.",
    ["h2","The bigger picture"],
    "Direct funding is one part of the work. Disasters are getting more frequent and more severe, and the systems meant to respond to them still route most resources away from the communities doing the work on the ground. That's why REBUILD also works for policy change: so that public recovery dollars reach local, community-rooted groups, and so that people hit hardest have a real say in how their communities are rebuilt.",
    "Our local chapters are part of that same idea. When people are organized before a disaster strikes, they're ready to act the moment it does.",
    image("neighbors-helping"),
    ["h2","How you can help"],
    "Donate. Every gift to our relief fund goes toward supporting local organizers on the front lines. [Link]",
    "Join a local chapter. Get connected with people preparing your community for what's next. [Link]",
    "Stay informed. Sign up for updates and weather alerts so you know when and where help is needed. [Link]",
  );
  const slugify = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
  return [
    ...latest.map(([title, category, date, description], i) => ({
      _id: `seed-news-latest-${i + 1}`, _type: "newsArticle", stream: "latest", title, category,
      slug: { _type: "slug", current: slugify(title) },
      publishedAt: `${date}T12:00:00Z`,
      heroImage: image(latestPhotos[i]),
      ...(i === 0 && { storyHeadline: "Relief for storm survivors in Gary, IN", storySubcopy: description }),
      body: i === 0 ? storyBody : copy(description), seo: seo(title, description),
    })),
    ...press.map(([title, outlet, externalUrl], i) => ({
      _id: `seed-news-press-${i + 1}`, _type: "newsArticle", stream: "press",
      title, outlet, externalUrl, category: "Press",
      publishedAt: `2026-10-${String(28 - i).padStart(2, "0")}T12:00:00Z`,
    })),
  ];
}

function partners(placeholderId) {
  const entries = [
    ["Down Home North Carolina", "North Carolina", "Community organizing"],
    ["Coastal Relief Partners", "Gulf Coast", "Disaster relief"],
    ["Texas Recovery Partners", "Texas", "Disaster recovery"],
    ["California Wildfire Recovery Partners", "California", "Wildfire recovery"],
    ["Appalachian Community Partners", "Appalachia", "Mutual aid"],
    ["Florida Preparedness Partners", "Florida", "Disaster preparedness"],
    ["Louisiana Recovery Partners", "Louisiana", "Disaster recovery"],
    ["Southeast Mutual Aid Partners", "Southeast", "Mutual aid"],
    ["Midwest Community Recovery Partners", "Midwest", "Disaster recovery"],
  ];
  return entries.map(([name, location, category], i) => ({
    _id: `seed-partner-${i + 1}`, _type: "partner", name, location, category, order: i + 1,
    logo: { _type: "image", asset: ref(placeholderId) },
  }));
}
