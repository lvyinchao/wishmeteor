import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { LAUNCH_WEEKLY_CATEGORY } from './lib/site';
import { SLUG_RE } from './lib/tool-schema';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    approved: z.boolean().default(false),
    title: z.string().max(70),
    description: z.string().min(80).max(220),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    /** A dated archive must explain why its original directory links are no longer offered. */
    archiveNote: z.string().trim().min(30).max(320).optional(),
    /** Slugs of /tool/* pages this article links to. Rendered as an inline box. */
    toolRefs: z.array(z.string().max(100).regex(SLUG_RE)),
    /** Optional results from this issue only, keyed by its featured listing slugs. */
    pickFindings: z.record(z.string().trim().min(20).max(180)).optional(),
    /** External evidence for claims made in the article. */
    sources: z.array(z.object({
      url: z.string().url(),
      title: z.string().trim().min(1),
      observedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      retired: z.boolean().optional(),
    })).default([]),
  }).refine(post => {
    if (new Set(post.toolRefs).size !== post.toolRefs.length) return false;
    if (post.pickFindings) {
      if (post.category !== LAUNCH_WEEKLY_CATEGORY) return false;
      const featured = post.toolRefs.slice(0, 5);
      if (Object.keys(post.pickFindings).some(slug => !featured.includes(slug))) return false;
    }
    if (post.archiveNote) {
      return post.category !== 'Product Review' && post.category !== LAUNCH_WEEKLY_CATEGORY
        && post.toolRefs.length === 0 && post.sources.length > 0
        && post.updatedDate !== undefined && post.updatedDate > post.pubDate;
    }
    if (post.category === 'Product Review') return post.toolRefs.length === 1;
    if (post.category === LAUNCH_WEEKLY_CATEGORY) return post.toolRefs.length >= 5;
    return post.category === 'community-events' || post.toolRefs.length >= 3;
  }, {
    path: ['toolRefs'], message: 'Use distinct project links. Include one for a review, at least five for Launch Weekly or at least three for a guide. Weekly findings must refer to the first five picks. A historical archive needs dated sources, an update date and no listing links.',
  }),
});

export const collections = { posts };
