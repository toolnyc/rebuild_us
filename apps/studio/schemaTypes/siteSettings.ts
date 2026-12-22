import { defineType, defineField, type FieldDefinition } from 'sanity';
import { contentGroups, headingPair, textPair } from './shared';

// Tabs for Settings. "es" holds every *Es field; topical tabs also hold their own Spanish twins.
const groups = [
  { name: 'announcement', title: 'Announcement', default: true },
  { name: 'watching', title: 'Currently watching' },
  { name: 'navigation', title: 'Navigation' },
  { name: 'footer', title: 'Footer' },
  { name: 'forms', title: 'Forms & donations' },
  { name: 'social', title: 'Social' },
  { name: 'ui', title: 'UI labels' },
  { name: 'es', title: 'Español' },
];

const collapsible = { collapsible: true, collapsed: false };
const fieldsets = [
  { name: 'language', title: 'Language switch', options: collapsible },
  { name: 'pagination', title: 'Pagination', options: collapsible },
  { name: 'share', title: 'Share', options: collapsible },
  { name: 'carousel', title: 'Carousel', options: collapsible },
  { name: 'guides', title: 'Guide sections', options: collapsible },
];

// Puts a shared textPair/headingPair in a topical tab. Its Spanish twin keeps "es" too.
const placed = (group: string, fields: FieldDefinition[], fieldset?: string) =>
  fields.map((field) => ({
    ...field,
    group: field.group === 'es' ? [group, 'es'] : group,
    ...(fieldset ? { fieldset } : {}),
  })) as FieldDefinition[];

// Spanish-only or Spanish twin string placed in a topical tab and in "es".
const spanishString = (group: string, name: string, title: string, fieldset?: string) =>
  defineField({ name, title, type: 'string', group: [group, 'es'], ...(fieldset ? { fieldset } : {}) });

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site Settings',
  type: 'document',
  groups,
  fieldsets,
  fields: [
    // Announcement
    defineField({
      name: 'showAnnouncement',
      title: 'Show announcement bar',
      type: 'boolean',
      initialValue: true,
      group: 'announcement',
    }),
    defineField({
      name: 'announcementText',
      title: 'Announcement text',
      type: 'string',
      group: 'announcement',
    }),
    spanishString('announcement', 'announcementTextEs', 'Announcement text (Español)'),
    defineField({
      name: 'announcementCtaLabel',
      title: 'Announcement CTA label',
      type: 'string',
      group: 'announcement',
    }),
    spanishString('announcement', 'announcementCtaLabelEs', 'Announcement CTA label (Español)'),
    defineField({
      name: 'announcementDestination',
      title: 'Announcement destination (URL or hash)',
      type: 'string',
      description: 'Accepts /path, #anchor, or https:// URL.',
      group: 'announcement',
    }),

    // Currently watching
    ...placed('watching', textPair('watchingLabel', 'Currently watching label')),
    defineField({
      name: 'currentlyWatching',
      title: 'Currently watching',
      type: 'array',
      group: 'watching',
      of: [
        {
          type: 'object',
          name: 'watchingItem',
          groups: contentGroups,
          fields: [
            ...textPair('text', 'Text', 'string', true),
            defineField({ name: 'url', title: 'URL', type: 'url' }),
            defineField({ name: 'urlEs', title: 'URL (Español)', type: 'url', group: 'es' }),
          ],
          preview: { select: { title: 'text' } },
        },
      ],
    }),

    // Navigation
    ...placed('navigation', textPair('navMenu', 'Mobile menu button label')),
    ...placed('navigation', textPair('navClose', 'Mobile menu close button label')),
    ...placed('navigation', textPair('navLabel', 'Main navigation accessible label')),
    ...placed('navigation', textPair('navGetHelp', 'Nav "Get Help" label')),
    // Nav "Resources" reuses the legacy navResourcesEs field below.
    defineField({ name: 'navResources', title: 'Nav "Resources" label', type: 'string', group: 'navigation' }),
    spanishString('navigation', 'navResourcesEs', 'Nav "Resources" label (Español)'),
    ...placed('navigation', textPair('navMembershipHub', 'Nav "Membership Hub" label')),
    ...placed('navigation', textPair('navGetInvolved', 'Nav "Get Involved" label')),
    ...placed('navigation', textPair('navMembership', 'Nav "Membership" label')),
    ...placed('navigation', textPair('navVolunteer', 'Nav "Volunteer" label')),
    ...placed('navigation', textPair('navNewsroom', 'Nav "Newsroom" label')),
    ...placed('navigation', textPair('navRebuildUs', 'Nav "Rebuild Us Fund" label')),
    ...placed('navigation', textPair('navDonate', 'Nav "Donate" label')),
    defineField({
      name: 'englishLanguageLabel',
      title: 'Switch to English label',
      type: 'string',
      initialValue: 'English',
      group: 'navigation',
      fieldset: 'language',
    }),
    defineField({
      name: 'spanishLanguageLabel',
      title: 'Switch to Spanish label',
      type: 'string',
      initialValue: 'Español',
      group: 'navigation',
      fieldset: 'language',
    }),

    // Footer
    ...placed('footer', textPair('footerAssociation', 'Footer Association heading')),
    ...placed('footer', textPair('footerRebuildUs', 'Footer "Rebuild Us Fund" heading')),
    ...placed('footer', textPair('footerRebuildUsHome', 'Footer "Rebuild Us Fund" link label')),
    ...placed('footer', textPair('footerFundPrivacy', 'Footer "RUF Privacy Policy" link label')),
    ...placed('footer', textPair('footerFundDonor', 'Footer "RUF Donor Disclosures" link label')),
    ...placed('footer', textPair('footerGetInvolved', 'Footer "Help us rebuild" heading')),
    ...placed('footer', headingPair('footerLegalDisclosure', 'Footer legal disclosure')),
    defineField({ name: 'footerCopyright', title: 'Footer copyright line', type: 'string', group: 'footer' }),
    spanishString('footer', 'footerCopyrightEs', 'Footer copyright line (Español)'),
    spanishString('footer', 'footerPrivacyEs', 'Footer "Privacy Policy" label (Español)'),

    // Forms & donations
    defineField({
      name: 'getInvolvedFormSrc',
      title: 'Get Involved form embed URL',
      type: 'string',
      description: 'Solidarity Tech embed URL for the Get Involved form (https://act.rebuild.us/.../embed).',
      initialValue: 'https://act.rebuild.us/web/embed',
      group: 'forms',
    }),
    ...placed('forms', textPair('defaultSignupHeading', 'Default signup heading')),
    ...placed('forms', textPair('defaultSignupSubcopy', 'Default signup subcopy', 'text')),
    ...placed('forms', textPair('signupFormLabel', 'Signup iframe accessible label')),
    defineField({
      name: 'donateCampaignId',
      title: 'Association Fundraise Up campaign ID',
      type: 'string',
      description: 'Fundraise Up campaign for the Association Donate card.',
      group: 'forms',
    }),
    defineField({
      name: 'rebuildUsCampaignId',
      title: 'Rebuild Us Fundraise Up campaign ID',
      type: 'string',
      description: 'Fundraise Up campaign for the Rebuild Us Donate card.',
      group: 'forms',
    }),

    // Social
    defineField({ name: 'instagramUrl', title: 'Instagram URL', type: 'url', group: 'social' }),
    defineField({ name: 'facebookUrl', title: 'Facebook URL', type: 'url', group: 'social' }),
    defineField({ name: 'youtubeUrl', title: 'YouTube URL', type: 'url', group: 'social' }),
    defineField({ name: 'xUrl', title: 'X URL', type: 'url', group: 'social' }),
    spanishString('social', 'followAlongEs', '"Follow along" social heading (Español)'),

    // UI labels
    ...placed('ui', textPair('paginationPrevious', 'Pagination "Previous" label'), 'pagination'),
    ...placed('ui', textPair('paginationNext', 'Pagination "Next" label'), 'pagination'),
    ...placed('ui', textPair('paginationLabel', 'Pagination aria label'), 'pagination'),
    ...placed('ui', textPair('shareLabel', 'Share label'), 'share'),
    ...placed('ui', textPair('shareCopy', 'Share "Copy link" label'), 'share'),
    ...placed('ui', textPair('shareCopied', 'Share "Copied" label'), 'share'),
    ...placed('ui', textPair('shareFailed', 'Share "Could not copy" label'), 'share'),
    ...placed('ui', textPair('carouselPrevious', 'Carousel "Previous" label'), 'carousel'),
    ...placed('ui', textPair('carouselNext', 'Carousel "Next" label'), 'carousel'),
    ...placed('ui', textPair('archiveLabel', 'News Archive fallback label')),
    spanishString('ui', 'backHomeEs', '"Back home" label (Español)'),
    spanishString('ui', 'videoPlayEs', '"Play video:" label (Español)'),
    spanishString('ui', 'downloadLabelEs', '"Download" label (Español)'),
    spanishString('ui', 'guidesEmptyEs', '"No guides yet." label (Español)'),
    spanishString('ui', 'guidesDisasterTipsheetsEs', 'Guide section "Disaster Tipsheets" (Español)', 'guides'),
    spanishString('ui', 'guidesSurvivorsEs', 'Guide section "For Survivors & Our Communities" (Español)', 'guides'),
    spanishString('ui', 'guidesFemaEs', 'Guide section "FEMA & Government Programs" (Español)', 'guides'),
    spanishString('ui', 'guidesInsuranceEs', 'Guide section "Insurance" (Español)', 'guides'),
  ],
});
