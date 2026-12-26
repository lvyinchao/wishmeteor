import type { CollectionEntry } from 'astro:content';
import { getPublicPosts } from '../../lib/public-content.ts';
import { LAUNCH_WEEKLY_CATEGORY } from '../../lib/site.ts';

export async function weeklyIssues() {
  return (await getPublicPosts())
    .filter(post => post.data.category === LAUNCH_WEEKLY_CATEGORY)
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** Prefer the product's own spelling in the article. D1 listings are unavailable at build time. */
export function referencedTools(post: CollectionEntry<'posts'>) {
  const names = new Map<string, string>();
  for (const [, label, slug] of (post.body ?? '').matchAll(/\[([^\]\n]+)\]\(\/tool\/([a-z0-9-]+)\)/g)) {
    if (!names.has(slug)) names.set(slug, label);
  }
  return post.data.toolRefs.map(slug => ({
    slug,
    name: names.get(slug) ?? slug.replace(/-[a-f0-9]{8}$/, '').split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' '),
  }));
}
