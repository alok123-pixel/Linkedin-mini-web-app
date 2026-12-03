import { useEffect, useState } from "react";

const DEFAULT_PHRASES = [
  "Search professionals...",
  "Search React or Node jobs...",
  "Search tech companies...",
  "Search posts & skills...",
];

/**
 * Cycles through placeholder strings with a smooth typewriter + delete animation.
 */
export function useTypingPlaceholder(
  phrases = DEFAULT_PHRASES,
  isPaused = false
) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (isPaused || !phrases.length) return undefined;

    const currentPhrase = phrases[phraseIndex % phrases.length];
    let delay = isDeleting ? 35 : 65;

    if (!isDeleting && charCount === currentPhrase.length) {
      delay = 1600;
    } else if (isDeleting && charCount === 0) {
      delay = 320;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting && charCount < currentPhrase.length) {
        setCharCount((prev) => prev + 1);
      } else if (!isDeleting && charCount === currentPhrase.length) {
        setIsDeleting(true);
      } else if (isDeleting && charCount > 0) {
        setCharCount((prev) => prev - 1);
      } else {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % phrases.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charCount, isDeleting, isPaused, phraseIndex, phrases]);

  const activePhrase = phrases[phraseIndex % phrases.length] || "";
  return activePhrase.slice(0, charCount);
}
