export type MessageLike = {
  id: string;
  chatId: string;
  authorId: string;
  authorName: string;
  text: string;
  time: number;
  waMsgId?: string;
  quotedWaMsgId?: string;
};

export type QuoteChainResult<T = MessageLike> = {
  rootMessage: T | null;
  traversedMessageIds: string[];
  traversedThreadIds: string[];
};

export type AssignDecision =
  | "quote_chain"
  | "ai_assignment"
  | "healed_assignment"
  | "create_new";

export type AssignThreadResult = {
  threadId: string | null;
  decision: AssignDecision;
  relatedMsgId: string | null;
  traversedThreadIds: string[];
};

export type ThreadAssignmentDetector = (
  userMessage: string,
) => Promise<{ continuesIndex: number | null }>;

export type ContextMessageItem<T = MessageLike> = {
  msgId: string;
  threadId: string | null;
  message: T;
};
