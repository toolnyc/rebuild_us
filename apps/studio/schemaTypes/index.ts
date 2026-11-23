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
  actionCta,
  editorialImage,
  formConfig,
  headlineSection,
  heroSlide,
  imagePair,
  linkCta,
  lockup48,
  photoCard,
  seo,
  statItem,
  surfaceCard,
} from "./shared";
import {
  campaign,
  newsArticle,
  partner,
  utilityPage,
} from "./collections";
import {
  getInvolvedPage,
  homePage,
  membershipHubPage,
  networkPage,
  newsroomPage,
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
  editorialImage,
  imagePair,
  seo,
  linkCta,
  contactCta,
  actionCta,
  heroSlide,
  surfaceCard,
  photoCard,
  lockup48,
  formConfig,
  statItem,
  headlineSection,

  // V2 singletons (fixed document IDs)
  homePage,
  networkPage,
  membershipHubPage,
  getInvolvedPage,
  newsroomPage,

  // V2 collections
  campaign,
  partner,
  newsArticle,
  utilityPage,
];
