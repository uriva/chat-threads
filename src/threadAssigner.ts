import { context, type Injection } from "@uri/inject";
import type {
  AssignThreadResult,
  ContextMessageItem,
  MessageLike,
} from "./types.ts";
import { resolveQuoteChain } from "./quoteChain.ts";
import { assignThread } from "./semanticAssignment.ts";

export const DEFAULT_MAX_AI_ASSIGNMENT_GAP_MS = 4 * 60 * 60 * 1000; // 4 hours

export type CreateThreadHandler<T = MessageLike> = (
  message: T,
) => Promise<string>;

const defaultCreateThread: CreateThreadHandler<MessageLike> = (
  _message: MessageLike,
): Promise<string> => Promise.resolve(crypto.randomUUID());

const createThreadCtx: Injection<CreateThreadHandler<MessageLike>> = context(
  defaultCreateThread,
);

export const injectCreateThread = createThreadCtx.inject;

export type AssignOptions<T extends MessageLike = MessageLike> = {
  maxAiAssignmentGapMs?: number;
  createThread?: CreateThreadHandler<T>;
  isThreadEligible?: (threadId: string) => Promise<boolean> | boolean;
};

const findFirstEligibleThread = async (
  threadIds: string[],
  isEligible: (threadId: string) => Promise<boolean> | boolean,
): Promise<string | null> => {
  for (const tid of threadIds) {
    if (await isEligible(tid)) return tid;
  }
  return null;
};

export const assignThreadForMessage = async <T extends MessageLike>(
  messageId: string,
  message: T,
  contextMessages: ContextMessageItem<T>[],
  options?: AssignOptions<T>,
): Promise<AssignThreadResult> => {
  const maxGapMs = options?.maxAiAssignmentGapMs ??
    DEFAULT_MAX_AI_ASSIGNMENT_GAP_MS;
  const isEligible = options?.isThreadEligible ?? (() => true);
  const createThreadFn = options?.createThread ?? createThreadCtx.access;

  // 1. Quote chain resolution
  if (message.quotedWaMsgId) {
    const quoteChain = await resolveQuoteChain<T>(message.quotedWaMsgId);
    const eligibleThreadId = await findFirstEligibleThread(
      quoteChain.traversedThreadIds,
      isEligible,
    );
    if (eligibleThreadId) {
      return {
        threadId: eligibleThreadId,
        decision: "quote_chain",
        relatedMsgId: quoteChain.rootMessage?.id ?? null,
        traversedThreadIds: quoteChain.traversedThreadIds,
      };
    }
  }

  // 2. AI semantic assignment
  const semanticCandidates = contextMessages.filter(
    (item) => message.time - item.message.time <= maxGapMs,
  );

  if (semanticCandidates.length > 0) {
    const relatedMsgId = await assignThread(
      messageId,
      message,
      semanticCandidates,
    );

    if (relatedMsgId) {
      const relatedCandidate = semanticCandidates.find((c) =>
        c.msgId === relatedMsgId
      );
      if (
        relatedCandidate?.threadId &&
        await isEligible(relatedCandidate.threadId)
      ) {
        return {
          threadId: relatedCandidate.threadId,
          decision: "ai_assignment",
          relatedMsgId,
          traversedThreadIds: [],
        };
      }

      // 3. Heal assignment by finding closest candidate with an eligible thread
      const candidatesWithThreads: ContextMessageItem<T>[] = [];
      for (const c of semanticCandidates) {
        if (
          c.msgId !== relatedMsgId && c.threadId && await isEligible(c.threadId)
        ) {
          candidatesWithThreads.push(c);
        }
      }

      if (candidatesWithThreads.length > 0 && relatedCandidate) {
        let closest = candidatesWithThreads[0];
        let minDiff = Math.abs(
          relatedCandidate.message.time - closest.message.time,
        );

        for (const c of candidatesWithThreads) {
          const diff = Math.abs(
            relatedCandidate.message.time - c.message.time,
          );
          if (diff < minDiff) {
            minDiff = diff;
            closest = c;
          }
        }

        if (minDiff <= maxGapMs && closest.threadId) {
          return {
            threadId: closest.threadId,
            decision: "healed_assignment",
            relatedMsgId,
            traversedThreadIds: [],
          };
        }
      }
    }
  }

  // 4. Create new thread
  const newThreadId = await createThreadFn(message);
  return {
    threadId: newThreadId,
    decision: "create_new",
    relatedMsgId: null,
    traversedThreadIds: [],
  };
};
