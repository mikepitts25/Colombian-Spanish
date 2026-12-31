export interface ExampleText {
  spanish: string;
  english?: string;
}

// Keep a natural pause between sentences without reading punctuation twice.
export function spokenSentence(value: string) {
  const text = value.trim();
  return !text || /[.!?…]["'”’»)]*$/.test(text) ? text : `${text}.`;
}

export function splitExampleText(example?: string): ExampleText | undefined {
  if (!example) return undefined;

  const [spanish, ...englishParts] = example.split('|');
  const english = englishParts.join('|').trim();

  return {
    spanish: spanish.trim(),
    english: english || undefined,
  };
}
