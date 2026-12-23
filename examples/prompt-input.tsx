"use client";

import { useEffect, useRef, useState } from "react";

import {
  LoadingState,
  LoadingStateLabel,
  LoadingStateMark,
} from "@/components/ui/motif/loading-state";
import {
  ModelPicker,
  PromptInput,
  PromptInputAttach,
  PromptInputAttachment,
  PromptInputEditor,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTrigger,
} from "@/registry/new-york/agents/prompt-input";
import type {
  PromptAttachment,
  PromptModel,
  PromptSegment,
  PromptTriggerItem,
} from "@/registry/new-york/agents/prompt-input";

const THUMB = "/attachment-demo.jpg";

const MODELS: PromptModel[] = [
  { id: "gpt-5.2", name: "GPT-5.2", provider: "openai" },
  { id: "claude-sonnet-4.5", name: "Claude Sonnet 4.5", provider: "anthropic" },
  { id: "gemini-3-pro", name: "Gemini 3 Pro", provider: "gemini" },
];

const SEEDED: PromptAttachment[] = [
  { id: "raven", name: "raven.jpg", src: THUMB },
  { id: "assets", name: "brand-assets.zip", progress: 34 },
];

const startTransfer = (
  id: string,
  signal: AbortSignal,
  setAttachments: React.Dispatch<React.SetStateAction<PromptAttachment[]>>
) => {
  const timer = window.setInterval(() => {
    setAttachments((current) =>
      current.map((file) => {
        if (file.id !== id || file.progress === undefined) {
          return file;
        }
        const next = Math.min(100, file.progress + 7);
        if (next >= 100) {
          window.clearInterval(timer);
        }
        return { ...file, progress: next };
      })
    );
  }, 200);

  signal.addEventListener(
    "abort",
    () => {
      window.clearInterval(timer);
    },
    { once: true }
  );
};

export const PromptInputDemo = () => {
  const [attachments, setAttachments] = useState<PromptAttachment[]>(SEEDED);
  const [model, setModel] = useState(MODELS[0].id);
  const [sent, setSent] = useState<string | null>(null);
  const previews = useRef<string[]>([]);
  const transfers = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const active = transfers.current;
    const urls = previews.current;
    for (const file of SEEDED) {
      if (file.progress === undefined || file.progress >= 100) {
        continue;
      }
      const controller = new AbortController();
      active.set(file.id, controller);
      startTransfer(file.id, controller.signal, setAttachments);
    }

    return () => {
      for (const controller of active.values()) {
        controller.abort();
      }
      active.clear();
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const pick = (files: File[]) => {
    const added = files.map((file, index) => {
      const preview = file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined;
      if (preview) {
        previews.current.push(preview);
      }
      return {
        id: `${file.name}-${Date.now()}-${index}`,
        name: file.name,
        progress: 0,
        src: preview,
      };
    });

    setAttachments((current) => [...current, ...added]);

    for (const file of added) {
      const controller = new AbortController();
      transfers.current.set(file.id, controller);
      startTransfer(file.id, controller.signal, setAttachments);
    }
  };

  const cancel = (id: string) => {
    transfers.current.get(id)?.abort();
    transfers.current.delete(id);
    setAttachments((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, progress: undefined, status: "cancelled" }
          : item
      )
    );
  };

  const remove = (id: string) => {
    transfers.current.get(id)?.abort();
    transfers.current.delete(id);
    setAttachments((current) => current.filter((item) => item.id !== id));
  };

  const answer = MODELS.find((entry) => entry.id === model)?.name ?? model;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <PromptInput onSubmit={setSent}>
        <PromptInputHeader>
          {attachments.map(({ id, ...chip }) => (
            <PromptInputAttachment
              key={id}
              {...chip}
              onCancel={() => cancel(id)}
              onRemove={() => remove(id)}
            />
          ))}
        </PromptInputHeader>

        <PromptInputTextarea placeholder="Review the current implementation and suggest the next improvement." />

        <PromptInputFooter>
          <PromptInputAttach onFiles={pick} />
          <ModelPicker models={MODELS} onValueChange={setModel} value={model} />
          <PromptInputSubmit />
        </PromptInputFooter>
      </PromptInput>

      <p aria-live="polite" className="min-h-5 text-muted-foreground text-xs">
        {sent ? `Sent to ${answer}: “${sent}”` : null}
      </p>
    </div>
  );
};

const NARROW: PromptModel[] = [
  { id: "gpt-5.2", name: "GPT-5.2", provider: "openai" },
  { id: "claude-sonnet-4.5", name: "Claude Sonnet 4.5", provider: "anthropic" },
];

export const PromptInputStreamingDemo = () => {
  const [streaming, setStreaming] = useState(false);

  useEffect(() => {
    if (!streaming) {
      return;
    }
    const timer = window.setTimeout(() => setStreaming(false), 2800);
    return () => window.clearTimeout(timer);
  }, [streaming]);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      {streaming ? (
        <LoadingState>
          <LoadingStateMark />
          <LoadingStateLabel>Thinking</LoadingStateLabel>
        </LoadingState>
      ) : null}
      <PromptInput
        onStop={() => setStreaming(false)}
        onSubmit={() => setStreaming(true)}
        streaming={streaming}
      >
        <PromptInputTextarea placeholder="Ask something that takes a while…" />
        <PromptInputFooter>
          <ModelPicker models={NARROW} />
          <PromptInputSubmit />
        </PromptInputFooter>
      </PromptInput>
    </div>
  );
};

const FILES: PromptTriggerItem[] = [
  { description: "components/chat", id: "agent-run", label: "agent-run.tsx" },
  { description: "components/chat", id: "message", label: "message.tsx" },
  { description: "registry", id: "registry", label: "registry.json" },
];

const COMMANDS: PromptTriggerItem[] = [
  { description: "Read the diff", id: "review", label: "review" },
  { description: "Write the failing test first", id: "test", label: "test" },
  { description: "Clear the conversation", id: "clear", label: "clear" },
];

export const PromptInputMentionDemo = () => {
  const [sent, setSent] = useState<PromptSegment[] | null>(null);

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-3">
      <PromptInput onSubmit={(_, segments) => setSent(segments)}>
        <PromptInputEditor placeholder="Type @ to point at a file, / to run a command.">
          <PromptInputTrigger char="@" items={FILES} />
          <PromptInputTrigger
            char="/"
            items={COMMANDS}
            lineStart
            onSelect={(item) => (item.id === "clear" ? false : undefined)}
          />
        </PromptInputEditor>
        <PromptInputFooter>
          <PromptInputSubmit />
        </PromptInputFooter>
      </PromptInput>

      <pre
        aria-live="polite"
        className="min-h-5 w-full overflow-x-auto text-muted-foreground text-xs"
      >
        {sent ? JSON.stringify(sent) : null}
      </pre>
    </div>
  );
};
