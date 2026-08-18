import { assertEquals } from "@std/assert";
import {
  injectGetMessageByWaMsgId,
  injectGetThreadIdsForMessage,
  resolveQuoteChain,
} from "../src/quoteChain.ts";
import type { MessageLike } from "../src/types.ts";

Deno.test("resolveQuoteChain follows quote chain to the root message", async () => {
  const messages: Record<string, MessageLike> = {
    msg1: {
      id: "id1",
      chatId: "chat1",
      authorId: "123",
      authorName: "Alice",
      text: "Root message",
      time: 1000,
      waMsgId: "msg1",
    },
    msg2: {
      id: "id2",
      chatId: "chat1",
      authorId: "456",
      authorName: "Bob",
      text: "Reply 1",
      time: 2000,
      waMsgId: "msg2",
      quotedWaMsgId: "msg1",
    },
    msg3: {
      id: "id3",
      chatId: "chat1",
      authorId: "789",
      authorName: "Charlie",
      text: "Reply 2",
      time: 3000,
      waMsgId: "msg3",
      quotedWaMsgId: "msg2",
    },
  };

  const threadMap: Record<string, string[]> = {
    id1: ["threadA"],
    id2: ["threadB"],
    id3: ["threadC"],
  };

  await injectGetMessageByWaMsgId((id: string) =>
    Promise.resolve(messages[id] ?? null)
  )(
    async () => {
      await injectGetThreadIdsForMessage((mid: string) =>
        Promise.resolve(threadMap[mid] ?? [])
      )(async () => {
        const result = await resolveQuoteChain("msg3");
        assertEquals(result.rootMessage?.id, "id1");
        assertEquals(result.traversedMessageIds, ["id3", "id2", "id1"]);
        assertEquals(
          result.traversedThreadIds.sort(),
          [
            "threadA",
            "threadB",
            "threadC",
          ].sort(),
        );
      })();
    },
  )();
});

Deno.test("resolveQuoteChain is cycle-safe", async () => {
  const messages: Record<string, MessageLike> = {
    waA: {
      id: "idA",
      chatId: "chat1",
      authorId: "123",
      authorName: "Alice",
      text: "Msg A",
      time: 1000,
      waMsgId: "waA",
      quotedWaMsgId: "waB",
    },
    waB: {
      id: "idB",
      chatId: "chat1",
      authorId: "456",
      authorName: "Bob",
      text: "Msg B",
      time: 2000,
      waMsgId: "waB",
      quotedWaMsgId: "waA",
    },
  };

  const result = await resolveQuoteChain("waB", {
    getMessageByWaMsgId: (id) => Promise.resolve(messages[id] ?? null),
  });

  assertEquals(result.rootMessage !== null, true);
  assertEquals(result.traversedMessageIds.length, 2);
});

Deno.test("resolveQuoteChain handles missing parent gracefully", async () => {
  const result = await resolveQuoteChain("nonexistent", {
    getMessageByWaMsgId: () => Promise.resolve(null),
  });

  assertEquals(result.rootMessage, null);
  assertEquals(result.traversedMessageIds, []);
  assertEquals(result.traversedThreadIds, []);
});
