// The words the reading of a question depends on, in one place for the speller.
//
// The rules read a question by closed lists of English words ("who", "most", "never",
// "through") and by the vocabulary in data/schema.json. A word that matches none of them
// is passed over, which is right for "lately" and wrong for "moost". So each list declares
// its words here, and spelling.ts takes a word that is one typing error from one of them
// as that word mistyped. This file imports nothing, so that any module can declare.

const READ = new Set<string>();

/** Declare words that some rule reads by name. */
export function reads(words: Iterable<string>): void {
  for (const w of words) READ.add(w.toLowerCase());
}

/** Is this one of the words a rule reads by name? */
export const isRead = (word: string): boolean => READ.has(word);
