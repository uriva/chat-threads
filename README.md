# @uri/chat-threads

Storage-agnostic conversation threading and context resolution for WhatsApp &
group chat messages.

## Features

- **Quote-Chain Traversal**: Cycle-safe resolution of `quotedWaMsgId` up the
  reply hierarchy to find root messages and connected threads.
- **Time-Gap Aware Transcripts**: Formats conversation context with relative
  elapsed time tags (e.g. `(5m later)`, `(2h later)`).
- **Conservative Semantic Assignment**: Robust prompt & schema to classify if a
  message continues an existing thread or starts a new topic, preventing
  over-merging in busy groups.
- **Zero Network Dependencies**: Uses `@uri/inject` (context injection) for
  LLMs, storage, and ID resolvers.

## Installation

```ts
import {
  assignThreadForMessage,
  formatContextTranscript,
  injectThreadAssignmentDetector,
  resolveQuoteChain,
} from "jsr:@uri/chat-threads";
```
