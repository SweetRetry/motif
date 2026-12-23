"use client";

import { useEffect, useRef, useState } from "react";

import { Attachment } from "@/registry/new-york/attachment";
import type { AttachmentStatus } from "@/registry/new-york/attachment";

const THUMB = "/attachment-demo.jpg";

interface DemoItem {
  id: string;
  name: string;
  progress?: number;
  src?: string;
  status?: AttachmentStatus;
}

const INITIAL: DemoItem[] = [
  { id: "photo", name: "raven.jpg", src: THUMB },
  { id: "photo-upload", name: "skyline.heic", progress: 24, src: THUMB },
  {
    id: "photo-cancelled",
    name: "draft-cover.png",
    src: THUMB,
    status: "cancelled",
  },
  { id: "photo-error", name: "scan-0421.heic", src: THUMB, status: "error" },
  { id: "upload", name: "brand-assets.zip", progress: 48 },
  { id: "ready", name: "payrollz-2026-q1-final.xlsx" },
  { id: "cancelled", name: "archive-2025.tar.gz", status: "cancelled" },
  { id: "error", name: "quarterly-report.pdf", status: "error" },
];

const startUpload = (
  id: string,
  signal: AbortSignal,
  setItems: React.Dispatch<React.SetStateAction<DemoItem[]>>
) => {
  const timer = window.setInterval(() => {
    setItems((current) =>
      current.map((item) =>
        item.id === id && item.progress !== undefined
          ? { ...item, progress: item.progress >= 92 ? 8 : item.progress + 6 }
          : item
      )
    );
  }, 180);

  signal.addEventListener(
    "abort",
    () => {
      window.clearInterval(timer);
    },
    { once: true }
  );
};

export const AttachmentDemo = () => {
  const [items, setItems] = useState(INITIAL);
  const transfers = useRef(new Map<string, AbortController>());

  useEffect(() => {
    const active = transfers.current;
    for (const item of INITIAL) {
      if (item.progress === undefined) {
        continue;
      }
      const controller = new AbortController();
      active.set(item.id, controller);
      startUpload(item.id, controller.signal, setItems);
    }

    return () => {
      for (const controller of active.values()) {
        controller.abort();
      }
      active.clear();
    };
  }, []);

  const cancel = (id: string) => {
    transfers.current.get(id)?.abort();
    transfers.current.delete(id);
    setItems((current) =>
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
    setItems((current) => current.filter((item) => item.id !== id));
  };

  return (
    <div className="flex w-full flex-wrap items-start gap-4">
      {items.map((item) => (
        <Attachment
          key={item.id}
          name={item.name}
          onCancel={() => cancel(item.id)}
          onRemove={() => remove(item.id)}
          progress={item.progress}
          src={item.src}
          status={item.status}
        />
      ))}
    </div>
  );
};
