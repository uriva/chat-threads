import { z } from "zod";
import { context, type Injection } from "@uri/inject";
import type {
  ContextMessageItem,
  MessageLike,
  ThreadAssignmentDetector,
} from "./types.ts";
import { formatContextTranscript, formatTimeGap } from "./format.ts";

export const threadAssignmentSchema: z.ZodObject<{
  continuesIndex: z.ZodNullable<z.ZodNumber>;
}> = z.object({
  continuesIndex: z
    .number()
    .nullable()
    .describe(
      "The 1-based index of the message in the provided portion that this new message semantically continues or responds to, or null if it starts a completely new topic.",
    ),
});

export const threadAssignmentSystemPrompt: string = [
  "You analyze a WhatsApp group conversation portion to determine which message a new message continues.",
  "You receive: (1) a list of the most recent messages, numbered [1], [2], [3], etc., with time gaps indicated between them, (2) a new message.",
  "Your job: determine which of the numbered messages the new message semantically continues, replies to, or responds to.",
  "Return the 1-based index of that message, or null if the new message starts a completely new, unrelated topic.",
  "CRITICAL - PREVENT OVER-MERGING: Be extremely conservative. In busy group chats, multiple completely independent discussions often happen concurrently.",
  "Only map the new message to a previous message index if you are highly confident they are part of the exact same specific discussion.",
  "If the new message introduces a different technology, product, question, topic, or context — even if both mention general software or AI concepts (e.g., Claude Code UI/UX is completely unrelated to Email Agents or Document Platforms) — you MUST return null.",
  "For explicitly non-technical group social/camp/event planning conversations (e.g., camp organizing, event logistics, or candidate evaluations), different aspects of the same planning effort are considered the same topic if they happen in close proximity. However, developer/technical discussions (even if in Hebrew, such as PDF extraction, OCR, Claude Code, or APIs) must ALWAYS be treated with extreme conservatism and kept strictly separate.",
  "Pay attention to the time gaps printed between messages (e.g., '(45m later)' or '(2h later)'). Large gaps strongly indicate the start of a new, unrelated discussion, especially if the topic changes.",
  "When in doubt, always return null (to start a new thread) instead of risking merging unrelated discussions.",
].join(" ");

const defaultDetector: ThreadAssignmentDetector = (
  _prompt: string,
): Promise<{ continuesIndex: number | null }> =>
  Promise.resolve({ continuesIndex: null });

const threadAssignmentDetectorCtx: Injection<ThreadAssignmentDetector> =
  context(defaultDetector);

export const injectThreadAssignmentDetector =
  threadAssignmentDetectorCtx.inject;

export const buildThreadAssignmentUserMessage = <T extends MessageLike>(
  newMessage: Pick<T, "authorName" | "text" | "time">,
  contextMessages: ContextMessageItem<T>[],
): string => {
  const portion = contextMessages.slice(-50);
  const transcript = formatContextTranscript(
    portion.map((item) => item.message),
  );
  const lastMsg = portion[portion.length - 1];
  const lastGapStr = lastMsg
    ? formatTimeGap(newMessage.time - lastMsg.message.time)
    : "";

  return [
    "Previous messages (1-based index):",
    transcript,
    "",
    ...(lastGapStr ? [lastGapStr] : []),
    `New message: ${newMessage.authorName}: ${newMessage.text}`,
  ].join("\n");
};

export const assignThread = async <T extends MessageLike>(
  newMsgId: string,
  newMessage: Pick<T, "authorName" | "text" | "time">,
  contextMessages: ContextMessageItem<T>[],
  overrides?: {
    detector?: ThreadAssignmentDetector;
  },
): Promise<string | null> => {
  const contextWithoutNew = contextMessages.filter(({ msgId }) =>
    msgId !== newMsgId
  );
  if (contextWithoutNew.length === 0) return null;

  const previousPortion = contextWithoutNew.slice(-50);
  const userMessage = buildThreadAssignmentUserMessage(
    newMessage,
    previousPortion,
  );
  const detector = overrides?.detector ?? threadAssignmentDetectorCtx.access;

  try {
    const { continuesIndex } = await detector(userMessage);
    if (
      continuesIndex !== null &&
      continuesIndex >= 1 &&
      continuesIndex <= previousPortion.length
    ) {
      return previousPortion[continuesIndex - 1].msgId;
    }
    return null;
  } catch (e) {
    console.error("[assignThread] Error:", e);
    return null;
  }
};
