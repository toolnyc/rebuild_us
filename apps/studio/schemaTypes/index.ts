import { siteSettings } from "./siteSettings";
import {
  splashPage,
  privacyPage,
  aboutPage,
  newsPage,
  resourcesPage,
  contactPage,
  caseStudiesPage,
  memberPortalPage,
} from "./pages";
import { resourceGuide, resourceVideo } from "./resources";
import { sharePage } from "./sharePage";
import {
  contactCta,
  donateCard,
  editorialImage,
  formConfig,
  headlineSection,
  highlightBlock,
  heroSlide,
  imagePair,
  imageText,
  linkCta,
  lockup48,
  photoCard,
  seo,
  surfaceCard,
  testimonial,
} from "./shared";
import {
  newsArticle,
  partner,
  utilityPage,
} from "./collections";
import {
  getInvolvedPage,
  homePage,
  membershipHubPage,
  newsroomPage,
  rebuildUsPage,
  donatePage,
} from "./pagesV2";

export const schemaTypes = [
  // Legacy: kept until the gated cutover (see docs/v2-standardization-diff.md §5.3)
  siteSettings,
  splashPage,
  privacyPage,
  aboutPage,
  newsPage,
  resourcesPage,
  contactPage,
  caseStudiesPage,
  memberPortalPage,
  resourceGuide,
  resourceVideo,
  sharePage,

  // V2 shared field shapes
  donateCard,
  editorialImage,
  imagePair,
  imageText,
  seo,
  linkCta,
  contactCta,
  heroSlide,
  surfaceCard,
  testimonial,
  photoCard,
  lockup48,
  formConfig,
  headlineSection,
  highlightBlock,

  // V2 singletons (fixed document IDs)
  homePage,
  membershipHubPage,
  getInvolvedPage,
  newsroomPage,
  rebuildUsPage,
  donatePage,

  // V2 collections
  partner,
  newsArticle,
  utilityPage,
];
