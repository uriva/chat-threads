import { assertEquals } from "@std/assert";
import {
  assignThread,
  injectThreadAssignmentDetector,
} from "../src/semanticAssignment.ts";
import type { ContextMessageItem, MessageLike } from "../src/types.ts";

Deno.test("assignThread returns matching message id when detector finds continuation", async () => {
  const contextMessages: ContextMessageItem<MessageLike>[] = [
    {
      msgId: "m1",
      threadId: "t1",
      message: {
        id: "m1",
        chatId: "c1",
        authorId: "a1",
        authorName: "Alice",
        text: "Selling iPhone 13 Pro",
        time: 1000,
      },
    },
    {
      msgId: "m2",
      threadId: "t2",
      message: {
        id: "m2",
        chatId: "c1",
        authorId: "a2",
        authorName: "Bob",
        text: "Looking for an apartment in Tel Aviv",
        time: 2000,
      },
    },
  ];

  const newMsg = {
    authorName: "Charlie",
    text: "Is the iPhone still available?",
    time: 3000,
  };

  await injectThreadAssignmentDetector((_prompt: string) =>
    Promise.resolve({
      continuesIndex: 1,
    })
  )(async () => {
    const matchedMsgId = await assignThread("m3", newMsg, contextMessages);
    assertEquals(matchedMsgId, "m1");
  })();
});

Deno.test("assignThread returns null when detector returns null (new topic)", async () => {
  const contextMessages: ContextMessageItem<MessageLike>[] = [
    {
      msgId: "m1",
      threadId: "t1",
      message: {
        id: "m1",
        chatId: "c1",
        authorId: "a1",
        authorName: "Alice",
        text: "Selling iPhone 13 Pro",
        time: 1000,
      },
    },
  ];

  const newMsg = {
    authorName: "Bob",
    text: "Anyone knows a good dentist?",
    time: 2000,
  };

  await injectThreadAssignmentDetector(() =>
    Promise.resolve({ continuesIndex: null })
  )(
    async () => {
      const matchedMsgId = await assignThread("m2", newMsg, contextMessages);
      assertEquals(matchedMsgId, null);
    },
  )();
});
