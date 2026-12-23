"use client";

import {
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileJson,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Paperclip,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type AttachmentStatus = "cancelled" | "error" | "ready" | "uploading";

export interface AttachmentProps {
  className?: string;
  /** Replaces the default per-type glyph. */
  icon?: ReactNode;
  /** Used as the label under a file attachment and for assistive tech. */
  name: string;
  onCancel?: () => void;
  onRemove?: () => void;
  /** 0–100. Omit once the upload has finished. */
  progress?: number;
  /** Image attachments render the picture instead of the glyph. */
  src?: string;
  /** Defaults to `uploading` while `progress` is under 100, otherwise `ready`. */
  status?: AttachmentStatus;
}

/**
 * The chip is a container query context and every internal dimension is a share of its
 * own width, so `className="size-20"` scales the whole chip instead of leaving a 56px
 * layout in a bigger box. 56px is the floor: below that the name and the remove button
 * stop being usable. Ratios come from the 112px reference, where 1cqw = 1.12px.
 */
/** The ring traces the card's own border, so the viewBox matches the base size. */
const RING_SIZE = 112;

/** Geometry of the traced rounded rect: inset from the card edge, corner radius and the
 *  stroke weight. */
const RING = { inset: 1.5, radius: 22.5, stroke: 3 } as const;

const RING_EDGE = RING_SIZE - RING.inset;
const RING_CORNER = RING.inset + RING.radius;
const RING_CORNER_END = RING_EDGE - RING.radius;
const arc = `A ${RING.radius} ${RING.radius} 0 0 1`;

/** The rounded rect as an explicit path, starting at the top centre and running
 *  clockwise. A `<rect>` would start just after the top-left corner, which `dashoffset`
 *  cannot fix: with a dash as long as the path the visible run is always pinned to the
 *  path start. */
const RING_PATH = [
  `M ${RING_SIZE / 2} ${RING.inset}`,
  `H ${RING_CORNER_END}`,
  `${arc} ${RING_EDGE} ${RING_CORNER}`,
  `V ${RING_CORNER_END}`,
  `${arc} ${RING_CORNER_END} ${RING_EDGE}`,
  `H ${RING_CORNER}`,
  `${arc} ${RING.inset} ${RING_CORNER_END}`,
  `V ${RING_CORNER}`,
  `${arc} ${RING_CORNER} ${RING.inset}`,
  "Z",
].join(" ");

/** Glyph per file extension; anything unlisted falls back to a plain page. */
const FILE_GLYPHS: Record<string, LucideIcon> = {
  avif: FileImage,
  bmp: FileImage,
  csv: FileSpreadsheet,
  doc: FileText,
  docx: FileText,
  gif: FileImage,
  gz: FileArchive,
  heic: FileImage,
  jpeg: FileImage,
  jpg: FileImage,
  js: FileCode,
  json: FileJson,
  jsx: FileCode,
  m4a: FileAudio,
  md: FileText,
  mov: FileVideo,
  mp3: FileAudio,
  mp4: FileVideo,
  ods: FileSpreadsheet,
  odt: FileText,
  pdf: FileText,
  png: FileImage,
  ppt: FileSpreadsheet,
  pptx: FileSpreadsheet,
  rar: FileArchive,
  rs: FileCode,
  svg: FileImage,
  tar: FileArchive,
  ts: FileCode,
  tsx: FileCode,
  txt: FileText,
  wav: FileAudio,
  webm: FileVideo,
  webp: FileImage,
  xls: FileSpreadsheet,
  xlsx: FileSpreadsheet,
  zip: FileArchive,
};

const glyphFor = (name: string) => {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  return FILE_GLYPHS[extension] ?? File;
};

const clamp = (value: number) => Math.max(0, Math.min(100, value));

/** Failed uploads read in the destructive token, everything else in `primary`. */
const ringTone = (failed: boolean) =>
  failed ? "stroke-destructive" : "stroke-primary";

const resolveStatus = ({
  progress,
  status,
}: {
  progress?: number;
  status?: AttachmentStatus;
}): AttachmentStatus => {
  if (status) {
    return status;
  }
  if (progress === undefined || progress >= 100) {
    return "ready";
  }
  return "uploading";
};

const resolveImageAlt = ({
  cancelled,
  failed,
  name,
  uploading,
}: {
  cancelled: boolean;
  failed: boolean;
  name: string;
  uploading: boolean;
}) => {
  if (uploading) {
    return "";
  }
  if (failed) {
    return `${name}, upload failed`;
  }
  if (cancelled) {
    return `${name}, upload cancelled`;
  }
  return name;
};

const AttachmentRing = ({
  failed,
  percent,
}: {
  failed: boolean;
  percent: number;
}) => (
  <svg
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 size-full"
    fill="none"
    viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
  >
    {/* `pathLength` normalises the perimeter to 100, so the dash maths is just
        `100 - percent` and the run grows clockwise from the top centre. */}
    <path
      className={cn(
        "transition-[stroke-dashoffset] duration-500 ease-linear",
        ringTone(failed)
      )}
      d={RING_PATH}
      pathLength={100}
      strokeDasharray="100"
      strokeDashoffset={100 - percent}
      strokeLinecap="round"
      strokeWidth={RING.stroke}
    />
  </svg>
);

const AttachmentGlyph = ({
  cancelled,
  children,
  name,
}: {
  cancelled: boolean;
  children?: ReactNode;
  name: string;
}) => {
  const Glyph = glyphFor(name);

  if (children) {
    return (
      <span
        className={cn(
          "shrink-0 text-muted-foreground [&_svg]:size-[28.6cqw]",
          cancelled && "opacity-45"
        )}
      >
        {children}
      </span>
    );
  }

  return (
    // No tile behind the glyph — the icon stands on the card, at the full slot size.
    <span
      className={cn(
        "relative grid size-[28.6cqw] shrink-0 place-items-center",
        cancelled && "opacity-45"
      )}
    >
      <Glyph
        className="size-[28.6cqw] fill-card stroke-muted-foreground"
        strokeWidth="1.5"
      />
      {/* Card-coloured disc: it knocks the clip out of the page outline. */}
      <span className="absolute -bottom-[5.4cqw] -left-[7.1cqw] grid size-[17.9cqw] place-items-center rounded-full bg-card">
        <Paperclip
          className="size-[14.3cqw] stroke-muted-foreground"
          strokeWidth="2"
        />
      </span>
    </span>
  );
};

const AttachmentBody = ({
  cancellable,
  cancelled,
  failed,
  icon,
  image,
  name,
  percent,
  uploading,
}: {
  cancellable: boolean;
  cancelled: boolean;
  failed: boolean;
  icon?: ReactNode;
  image: boolean;
  name: string;
  percent: number;
  uploading: boolean;
}) => (
  // Container units resolve against an ancestor container, never the element that
  // declares it, so the padding has to sit one layer in.
  <div className="absolute inset-0 flex flex-col p-[12.5cqw]">
    <div className="flex items-start justify-between gap-2">
      {image ? null : (
        <AttachmentGlyph cancelled={cancelled} name={name}>
          {icon}
        </AttachmentGlyph>
      )}
      {uploading ? (
        <span
          aria-hidden="true"
          // Ratios would render 8px type at the 56px floor, so text keeps a minimum.
          className={cn(
            "ml-auto pt-0.5 font-medium text-[max(10px,14.3cqw)] text-primary tabular-nums transition-opacity duration-150",
            cancellable &&
              "opacity-0 [@media(hover:hover)]:opacity-100 [@media(hover:hover)]:group-hover/attachment:opacity-0 [@media(hover:hover)]:group-focus-within/attachment:opacity-0"
          )}
        >
          {percent}%
        </span>
      ) : null}
    </div>
    {/* A preview carries its own identity, so it never shows the name. */}
    {image ? null : (
      <p
        className={cn(
          "mt-auto truncate text-[max(9px,12.5cqw)]",
          failed && "text-destructive",
          cancelled && "text-muted-foreground/60 line-through",
          !(failed || cancelled) && "text-muted-foreground"
        )}
      >
        {name}
        {failed ? <span className="sr-only"> (upload failed)</span> : null}
        {cancelled ? (
          <span className="sr-only"> (upload cancelled)</span>
        ) : null}
      </p>
    )}
  </div>
);

const AttachmentAction = ({
  image,
  name,
  onAction,
  uploading,
}: {
  image: boolean;
  name: string;
  onAction: () => void;
  uploading: boolean;
}) => (
  <button
    aria-label={uploading ? `Cancel ${name}` : `Remove ${name}`}
    className={cn(
      "absolute top-[3.6cqw] right-[3.6cqw] grid size-[30.4cqw] cursor-pointer place-items-center rounded-full outline-none transition-[background-color,color,opacity,scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring active:scale-95",
      image
        ? "bg-background/50 text-foreground/60 backdrop-blur-sm hover:bg-background/80 hover:text-foreground"
        : "text-muted-foreground/40 hover:bg-foreground/10 hover:text-foreground",
      uploading &&
        "opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/attachment:opacity-100 [@media(hover:hover)]:group-focus-within/attachment:opacity-100"
    )}
    onClick={onAction}
    type="button"
  >
    <X
      className={cn("size-[16.1cqw]", image && "drop-shadow-sm")}
      strokeWidth="1.75"
    />
  </button>
);

export const Attachment = ({
  className,
  icon,
  name,
  onCancel,
  onRemove,
  progress,
  src,
  status,
}: AttachmentProps) => {
  const state = resolveStatus({ progress, status });
  const uploading = state === "uploading";
  const failed = state === "error";
  const cancelled = state === "cancelled";
  const percent = clamp(progress ?? 0);
  const image = Boolean(src);
  const action = uploading ? (onCancel ?? onRemove) : onRemove;

  return (
    <div
      className={cn(
        "group/attachment @container relative size-14 shrink-0 rounded-[21.4%] border bg-card",
        cancelled
          ? "border-dashed border-muted-foreground/40"
          : "border-border",
        className
      )}
      data-state={state}
    >
      {uploading ? (
        <progress
          aria-label={`Uploading ${name}`}
          className="sr-only"
          max={100}
          value={percent}
        />
      ) : null}

      {image ? (
        // The preview replaces the glyph. The wash pulls the photo towards the theme
        // background so the shared ring and percentage stay legible in either mode.
        <span className="absolute inset-0 overflow-hidden rounded-[21.4%]">
          {/* The name still labels the image for assistive tech. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt={resolveImageAlt({ cancelled, failed, name, uploading })}
            className={cn(
              "size-full object-cover",
              cancelled && "opacity-50 grayscale"
            )}
            src={src}
          />
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-0",
              (uploading || failed) && "bg-background/60",
              cancelled && "bg-background/50"
            )}
          />
        </span>
      ) : null}

      <AttachmentBody
        cancellable={Boolean(action)}
        cancelled={cancelled}
        failed={failed}
        icon={icon}
        image={image}
        name={name}
        percent={percent}
        uploading={uploading}
      />

      {uploading || failed ? (
        <AttachmentRing failed={failed} percent={failed ? 100 : percent} />
      ) : null}

      {action ? (
        <AttachmentAction
          image={image}
          name={name}
          onAction={action}
          uploading={uploading}
        />
      ) : null}
    </div>
  );
};
