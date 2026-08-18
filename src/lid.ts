import { context, type Injection } from "@uri/inject";

export const isLid = (id: string): boolean => id.endsWith("@lid");

export type LidResolver = (lid: string) => Promise<string | null>;

const defaultLidResolver: LidResolver = (
  _lid: string,
): Promise<string | null> => Promise.resolve(null);

const lidResolverCtx: Injection<LidResolver> = context(defaultLidResolver);

export const injectLidResolver = lidResolverCtx.inject;

export const resolveAuthorId = async (
  authorId: string,
  overrides?: { lidResolver?: LidResolver },
): Promise<string> => {
  if (!isLid(authorId)) return authorId;
  const resolver = overrides?.lidResolver ?? lidResolverCtx.access;
  const resolved = await resolver(authorId);
  return resolved ?? authorId;
};
