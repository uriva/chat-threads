import type { MessageLike } from "./types.ts";

export const formatTimeGap = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return "";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `(${minutes}m later)`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `(${hours}h later)`;
  const days = Math.floor(hours / 24);
  return `(${days}d later)`;
};

export const formatAuthor = (authorName: string, authorId: string): string =>
  /^\d+$/.test(authorId)
    ? `${authorName} (https://wa.me/${authorId})`
    : authorName;

export const formatContextTranscript = (
  messages: Array<Pick<MessageLike, "authorName" | "text" | "time">>,
): string => {
  const lines: string[] = [];
  messages.forEach((current, idx) => {
    if (idx > 0) {
      const prev = messages[idx - 1];
      const gapStr = formatTimeGap(current.time - prev.time);
      if (gapStr) lines.push(gapStr);
    }
    lines.push(`[${idx + 1}] ${current.authorName}: ${current.text}`);
  });
  return lines.join("\n");
};

export const TEXT_SEARCH_MAX_LEN = 500;

export const toTextSearch = (
  text: string,
  maxLen = TEXT_SEARCH_MAX_LEN,
): string => text.slice(0, maxLen).toLowerCase();
