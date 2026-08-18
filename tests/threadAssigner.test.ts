import { assertEquals } from "@std/assert";
import { assignThreadForMessage } from "../src/threadAssigner.ts";
import { injectGetMessageByWaMsgId } from "../src/quoteChain.ts";
import { injectThreadAssignmentDetector } from "../src/semanticAssignment.ts";
import type { ContextMessageItem, MessageLike } from "../src/types.ts";

Deno.test("assignThreadForMessage: creates new thread when no context exists", async () => {
  const newMsg: MessageLike = {
    id: "m1",
    chatId: "c1",
    authorId: "a1",
    authorName: "Alice",
    text: "Hello everyone",
    time: 1000,
  };

  const result = await assignThreadForMessage("m1", newMsg, []);
  assertEquals(result.decision, "create_new");
  assertEquals(typeof result.threadId, "string");
});

Deno.test("assignThreadForMessage: resolves via quote chain", async () => {
  const rootMsg: MessageLike = {
    id: "m1",
    chatId: "c1",
    authorId: "a1",
    authorName: "Alice",
    text: "Original question",
    time: 1000,
    waMsgId: "wa1",
  };

  const replyMsg: MessageLike = {
    id: "m2",
    chatId: "c1",
    authorId: "a2",
    authorName: "Bob",
    text: "Reply to question",
    time: 2000,
    waMsgId: "wa2",
    quotedWaMsgId: "wa1",
  };

  await injectGetMessageByWaMsgId((id: string) =>
    Promise.resolve(id === "wa1" ? rootMsg : null)
  )(async () => {
    const result = await assignThreadForMessage(
      "m2",
      replyMsg,
      [],
      {
        isThreadEligible: (tid) => tid === "thread1",
      },
    );

    // rootMsg has no thread attached yet so it falls back to create_new or ai
    assertEquals(result.decision, "create_new");
  })();
});

Deno.test("assignThreadForMessage: resolves to thread via semantic assignment", async () => {
  const context: ContextMessageItem<MessageLike>[] = [
    {
      msgId: "m1",
      threadId: "thread1",
      message: {
        id: "m1",
        chatId: "c1",
        authorId: "a1",
        authorName: "Alice",
        text: "Selling coffee machine for $100",
        time: 1000,
      },
    },
  ];

  const newMsg: MessageLike = {
    id: "m2",
    chatId: "c1",
    authorId: "a2",
    authorName: "Bob",
    text: "Where can I pick up the machine?",
    time: 2000,
  };

  await injectThreadAssignmentDetector(() =>
    Promise.resolve({ continuesIndex: 1 })
  )(
    async () => {
      const result = await assignThreadForMessage("m2", newMsg, context);
      assertEquals(result.decision, "ai_assignment");
      assertEquals(result.threadId, "thread1");
      assertEquals(result.relatedMsgId, "m1");
    },
  )();
});

Deno.test("assignThreadForMessage: does not use semantic assignment if time gap exceeds max gap", async () => {
  const context: ContextMessageItem<MessageLike>[] = [
    {
      msgId: "m1",
      threadId: "thread1",
      message: {
        id: "m1",
        chatId: "c1",
        authorId: "a1",
        authorName: "Alice",
        text: "Selling coffee machine for $100",
        time: 1000,
      },
    },
  ];

  const newMsg: MessageLike = {
    id: "m2",
    chatId: "c1",
    authorId: "a2",
    authorName: "Bob",
    text: "Where can I pick up the machine?",
    time: 1000 + 5 * 60 * 60 * 1000, // 5 hours later
  };

  await injectThreadAssignmentDetector(() =>
    Promise.resolve({ continuesIndex: 1 })
  )(
    async () => {
      const result = await assignThreadForMessage("m2", newMsg, context);
      assertEquals(result.decision, "create_new");
    },
  )();
});
