export type ThreadTraversals = {
  threadId: string;
  traversedThreadIds: string[];
};

export type MergeGroup = {
  targetThreadId: string;
  sourceThreadIds: string[];
};

export const computeMergeGroups = (
  threads: ThreadTraversals[],
): MergeGroup[] => {
  const parent = new Map<string, string>();

  const find = (id: string): string => {
    let root = id;
    while (parent.get(root) !== root && parent.has(root)) {
      root = parent.get(root)!;
    }
    let curr = id;
    while (curr !== root && parent.has(curr)) {
      const next = parent.get(curr)!;
      parent.set(curr, root);
      curr = next;
    }
    return root;
  };

  const union = (a: string, b: string) => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) {
      parent.set(rootB, rootA);
    }
  };

  for (const t of threads) {
    parent.set(t.threadId, t.threadId);
  }

  for (const t of threads) {
    for (const otherId of t.traversedThreadIds) {
      if (parent.has(otherId)) {
        union(t.threadId, otherId);
      }
    }
  }

  const clusters = new Map<string, string[]>();
  for (const t of threads) {
    const root = find(t.threadId);
    const list = clusters.get(root) ?? [];
    list.push(t.threadId);
    clusters.set(root, list);
  }

  const groups: MergeGroup[] = [];
  for (const [, members] of clusters.entries()) {
    if (members.length > 1) {
      const [target, ...sources] = members;
      groups.push({
        targetThreadId: target,
        sourceThreadIds: sources,
      });
    }
  }

  return groups;
};
