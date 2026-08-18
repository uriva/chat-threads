import { context, type Injection } from "@uri/inject";
import type { MessageLike, QuoteChainResult } from "./types.ts";

export const QUOTE_CHAIN_MAX_DEPTH = 50;

export type GetMessageByWaMsgId<T = MessageLike> = (
  waMsgId: string,
) => Promise<T | null>;

export type GetThreadIdsForMessage = (
  messageId: string,
) => Promise<string[]>;

const defaultGetMessage: GetMessageByWaMsgId<MessageLike> = (
  _id: string,
): Promise<MessageLike | null> => Promise.resolve(null);

const defaultGetThreadIds: GetThreadIdsForMessage = (
  _id: string,
): Promise<string[]> => Promise.resolve([]);

const getMessageByWaMsgIdCtx: Injection<GetMessageByWaMsgId<MessageLike>> =
  context(
    defaultGetMessage,
  );

const getThreadIdsForMessageCtx: Injection<GetThreadIdsForMessage> = context(
  defaultGetThreadIds,
);

export const injectGetMessageByWaMsgId = getMessageByWaMsgIdCtx.inject;
export const injectGetThreadIdsForMessage = getThreadIdsForMessageCtx.inject;

const stepQuoteChain = async <T extends MessageLike>(
  current: T,
  seenWaIds: Set<string>,
  traversedMessageIds: string[],
  traversedThreadIds: Set<string>,
  depth: number,
  getMessage: GetMessageByWaMsgId<T>,
  getThreadIds: GetThreadIdsForMessage,
): Promise<QuoteChainResult<T>> => {
  traversedMessageIds.push(current.id);
  const tids = await getThreadIds(current.id);
  tids.forEach((t) => traversedThreadIds.add(t));

  if (
    !current.quotedWaMsgId ||
    depth >= QUOTE_CHAIN_MAX_DEPTH ||
    seenWaIds.has(current.quotedWaMsgId)
  ) {
    return {
      rootMessage: current,
      traversedMessageIds,
      traversedThreadIds: Array.from(traversedThreadIds),
    };
  }

  seenWaIds.add(current.quotedWaMsgId);
  const parent = await getMessage(current.quotedWaMsgId);
  if (!parent) {
    return {
      rootMessage: current,
      traversedMessageIds,
      traversedThreadIds: Array.from(traversedThreadIds),
    };
  }

  return stepQuoteChain(
    parent,
    seenWaIds,
    traversedMessageIds,
    traversedThreadIds,
    depth + 1,
    getMessage,
    getThreadIds,
  );
};

export const resolveQuoteChain = async <T extends MessageLike>(
  quotedWaMsgId: string,
  overrides?: {
    getMessageByWaMsgId?: GetMessageByWaMsgId<T>;
    getThreadIdsForMessage?: GetThreadIdsForMessage;
  },
): Promise<QuoteChainResult<T>> => {
  const getMessage: GetMessageByWaMsgId<T> = overrides?.getMessageByWaMsgId ??
    (getMessageByWaMsgIdCtx.access as GetMessageByWaMsgId<T>);
  const getThreadIds = overrides?.getThreadIdsForMessage ??
    getThreadIdsForMessageCtx.access;

  const start = await getMessage(quotedWaMsgId);
  if (!start) {
    return {
      rootMessage: null,
      traversedMessageIds: [],
      traversedThreadIds: [],
    };
  }

  return stepQuoteChain<T>(
    start,
    new Set([quotedWaMsgId]),
    [],
    new Set<string>(),
    0,
    getMessage,
    getThreadIds,
  );
};
