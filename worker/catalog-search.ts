import { canonicalProductUrl } from '../src/lib/tool-schema.ts';

interface Search {
  predicate: string;
  values: string[];
  rank: string;
  rankValues: string[];
}

const name = "json_extract(t.content_json,'$.name')";
const tags = "json_extract(t.content_json,'$.tags')";
const summary = "json_extract(t.content_json,'$.summary')";
const description = "json_extract(t.content_json,'$.description')";
const compactName = `lower(replace(replace(${name},' ',''),'-',''))`;
const contains = (field: string) => `${field} LIKE ? ESCAPE '\\'`;
const pattern = (term: string) => '%' + term.replace(/[\\%_]/g, c => '\\' + c) + '%';

// Match common task verbs and their nouns only in names and tags. Extending
// this to body text also finds incidental mentions like "generate a link".
function taskWord(word: string): string {
  const term=word.toLowerCase();
  if (/^transcri(?:be[ds]?|bers?|bing|pts?|ptions?)$/.test(term)) return 'transcri';
  return /^(generat|translat|illustrat|annotat)(?:e[ds]?|ing|ors?|ions?)$/.exec(term)?.[1] ?? word;
}

/** Only fixed SQL expressions are interpolated. All user data is bound. */
export function catalogSearch(query: string): Search {
  const phrase = query.replace(/\s+/gu,' ').trim();
  const target = !phrase.includes(' ') && phrase.includes('.')
    ? canonicalProductUrl(/^https?:\/\//i.test(phrase) ? phrase : 'https://' + phrase)
    : null;
  if (target) {
    // A hosted app, repository or store listing has its own project key.
    // Never substitute the platform's root when a project key was supplied.
    const direct = target.domain === target.projectKey ? 't.root_domain=?' : 't.dedupe_key=?';
    const alias = 't.slug=(SELECT slug FROM product_identity_aliases WHERE alias_key=?)';
    return {
      predicate: `(${direct} OR ${alias} OR ${name}=? COLLATE NOCASE)`,
      values: [target.projectKey, target.projectKey, phrase],
      rank: `CASE WHEN ${direct} THEN 3 WHEN ${alias} THEN 2 ELSE 1 END`,
      rankValues: [target.projectKey, target.projectKey],
    };
  }

  const compact = phrase.toLowerCase().replace(/[ -]/g, '');
  const words = [...new Set(phrase.split(' '))].slice(0, 6);
  const variants = words.map(taskWord);
  const taskPatterns = variants.map(pattern);
  const fields = [name, tags, summary, description];
  const perWord = '(' + fields.map(contains).join(' OR ') + ')';
  const wordPredicates = words.map(() => perWord).join(' AND ');
  const wordValues = words.flatMap(word => fields.map(() => pattern(word)));
  const exact = compact ? `${compactName}=?` : `${name}=? COLLATE NOCASE`;
  // A compact name also allows "Read To Audio" to find "ReadToAudio".
  const full = pattern(phrase);
  const everyWordIn = (field: string) => words.map(() => contains(field)).join(' AND ');
  // Require all related words in a single high-signal field before admitting
  // a result whose body doesn't literally mention the entire query.
  const tasks = variants.some((word,i) => word !== words[i]);
  const related = tasks ? ` OR (${everyWordIn(name)}) OR (${everyWordIn(tags)})` : '';
  return {
    predicate: `(${exact} OR (${wordPredicates})${related})`,
    values: [compact || phrase, ...wordValues, ...(tasks ? [...taskPatterns, ...taskPatterns] : [])],
    rank: `CASE
      WHEN ${exact} THEN 9
      WHEN ${contains(name)} THEN 8
      WHEN ${contains(tags)} THEN 7
      WHEN ${contains(summary)} THEN 6
      WHEN ${everyWordIn(name)} THEN 5
      WHEN ${everyWordIn(tags)} THEN 4
      WHEN ${everyWordIn(summary)} THEN 3
      WHEN ${contains(description)} THEN 2
      ELSE 1 END`,
    rankValues: [compact || phrase, full, full, full, ...taskPatterns, ...taskPatterns, ...words.map(pattern), full],
  };
}
