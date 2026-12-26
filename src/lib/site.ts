export const SITE = {
  name: 'WishMeteor',
  host: 'wishmeteor.net',
  url: 'https://wishmeteor.net',
  tagline: 'A little starlight for the things you are building.',
  description:
    'Find AI tools by task, compare pricing and read hands-on launch notes. Submit your own tool or light a star for a maker.',
  sender: 'WishMeteor <support@wishmeteor.net>',
  email: 'support@wishmeteor.net',
  /** Public promise on /submit: hard caps that keep the link pool editorial. */
  dailyLaunchCap: 9,
  perRoundCap: 3,
  /** Outbound dofollow links rendered on a single listing page. */
  maxDofollowPerPage: 24,
  /** A link that has not been reachable for this long loses dofollow. */
  staleAfterDays: 120,
  minDescriptionChars: 300,
} as const;

export const LAUNCH_WEEKLY_CATEGORY = 'Launch Weekly';
