import { assertEquals } from "@std/assert";
import {
  formatAuthor,
  formatContextTranscript,
  formatTimeGap,
  toTextSearch,
} from "../src/format.ts";

Deno.test("formatTimeGap formats various durations", () => {
  assertEquals(formatTimeGap(30 * 1000), "");
  assertEquals(formatTimeGap(5 * 60 * 1000), "(5m later)");
  assertEquals(formatTimeGap(2 * 60 * 60 * 1000), "(2h later)");
  assertEquals(formatTimeGap(3 * 24 * 60 * 60 * 1000), "(3d later)");
});

Deno.test("formatAuthor adds wa.me link for numeric IDs", () => {
  assertEquals(
    formatAuthor("Alice", "972501234567"),
    "Alice (https://wa.me/972501234567)",
  );
  assertEquals(formatAuthor("Bob", "alice_username"), "Bob");
});

Deno.test("formatContextTranscript formats messages with time gaps", () => {
  const transcript = formatContextTranscript([
    { authorName: "Alice", text: "Hello", time: 1000 },
    { authorName: "Bob", text: "Hi Alice", time: 1000 + 600 * 1000 },
    { authorName: "Alice", text: "Can you help?", time: 1000 + 7200 * 1000 },
  ]);

  assertEquals(
    transcript,
    [
      "[1] Alice: Hello",
      "(10m later)",
      "[2] Bob: Hi Alice",
      "(1h later)",
      "[3] Alice: Can you help?",
    ].join("\n"),
  );
});

Deno.test("toTextSearch lowercases and truncates", () => {
  assertEquals(toTextSearch("HELLO World", 10), "hello worl");
});
