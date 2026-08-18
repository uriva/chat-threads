import { assertEquals } from "@std/assert";
import { computeMergeGroups } from "../src/reconcile.ts";

Deno.test("computeMergeGroups merges connected thread clusters", () => {
  const threads = [
    { threadId: "t1", traversedThreadIds: ["t2"] },
    { threadId: "t2", traversedThreadIds: ["t1"] },
    { threadId: "t3", traversedThreadIds: [] },
    { threadId: "t4", traversedThreadIds: ["t5"] },
    { threadId: "t5", traversedThreadIds: ["t4"] },
  ];

  const groups = computeMergeGroups(threads);

  assertEquals(groups.length, 2);
  const t1Group = groups.find((g) =>
    g.targetThreadId === "t1" || g.sourceThreadIds.includes("t1")
  );
  assertEquals(t1Group !== undefined, true);
  assertEquals(
    [t1Group!.targetThreadId, ...t1Group!.sourceThreadIds].sort(),
    ["t1", "t2"].sort(),
  );

  const t4Group = groups.find((g) =>
    g.targetThreadId === "t4" || g.sourceThreadIds.includes("t4")
  );
  assertEquals(t4Group !== undefined, true);
  assertEquals(
    [t4Group!.targetThreadId, ...t4Group!.sourceThreadIds].sort(),
    ["t4", "t5"].sort(),
  );
});

Deno.test("computeMergeGroups returns empty array when all threads are disjoint", () => {
  const threads = [
    { threadId: "t1", traversedThreadIds: [] },
    { threadId: "t2", traversedThreadIds: [] },
    { threadId: "t3", traversedThreadIds: [] },
  ];

  const groups = computeMergeGroups(threads);
  assertEquals(groups.length, 0);
});
