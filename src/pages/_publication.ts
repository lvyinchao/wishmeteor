import { SITE } from '../lib/site.ts';

/** Keep the ordinary allocation and both routes outside it together in public guidance. */
export const publicationLimits = `Under the standard schedule, up to ${SITE.perRoundCap} ordinary entries go live per review round and ${SITE.dailyLaunchCap} per day (UTC). Recorded batch exceptions allow additional reviewed submissions on a specified day. Verified accounts authorized for automatic publication can publish directly outside these limits.`;
