"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { readFileAsDataUrl } from "@/lib/profile/demo-profile";
import { hasCameraEvidence, isSupportedImageFile, readFileBytes } from "@/lib/posts/exif";
import {
  createDemoPost,
  updateDemoPost,
  type DemoPost,
  type NewPostImage,
  type PostArt,
} from "@/lib/posts/demo-posts";
import { PostImageVisual } from "@/components/posts/post-viewer";
import * as C from "@/lib/posts/copy";

const MAX_IMAGES = 8;

const UPLOAD_ARTS: PostArt[] = [
  { gradient: "linear-gradient(135deg,#1f2937,#111827)", emoji: "📷" },
  { gradient: "linear-gradient(135deg,#374151,#0f172a)", emoji: "📸" },
  { gradient: "linear-gradient(135deg,#1e293b,#020617)", emoji: "🖼️" },
];

function artFor(file: File, index: number): PostArt {
  let hash = 0;
  const source = `${file.name}-${file.size}-${index}`;
  for (let i = 0; i < source.length; i++) {
    hash = (hash * 31 + source.charCodeAt(i)) | 0;
  }
  return UPLOAD_ARTS[Math.abs(hash) % UPLOAD_ARTS.length]!;
}

interface CreatePostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  takerId: number;
  editing?: DemoPost | null;
  onCreated?: (post: DemoPost) => void;
  onUpdated?: () => void;
}

export function CreatePostDialog({
  open,
  onOpenChange,
  takerId,
  editing,
  onCreated,
  onUpdated,
}: CreatePostDialogProps) {
  const { toast } = useToast();
  const [images, setImages] = React.useState<NewPostImage[]>(() =>
    editing
      ? editing.images.map((image) => ({ dataUrl: image.dataUrl, art: image.art }))
      : [],
  );
  const [caption, setCaption] = React.useState(editing?.caption ?? "");
  const [skippedCount, setSkippedCount] = React.useState<number | null>(null);
  const [busy, setBusy] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const isEdit = Boolean(editing);

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return;
    if (images.length >= MAX_IMAGES) {
      toast({ title: C.ONLY_8_IMAGES_ALLOWED, variant: "warning" });
      return;
    }
    let skipped = 0;
    const valid: { dataUrl: string; art: PostArt }[] = [];
    for (const file of files) {
      const supported = isSupportedImageFile(file);
      const bytes = supported ? await readFileBytes(file) : new Uint8Array(0);
      if (!hasCameraEvidence(file, bytes)) {
        skipped++;
        continue;
      }
      const dataUrl = await readFileAsDataUrl(file);
      valid.push({ dataUrl, art: artFor(file, valid.length) });
      if (images.length + valid.length >= MAX_IMAGES) break;
    }

    if (skipped === 0) setSkippedCount(null);
    else setSkippedCount(skipped);
    if (valid.length === 0) return;

    const combined = [...images, ...valid].slice(0, MAX_IMAGES);
    setImages(combined);
    if (combined.length > MAX_IMAGES || files.length + images.length > MAX_IMAGES) {
      toast({ title: C.ONLY_8_IMAGES_ALLOWED, variant: "warning" });
    }
  };

  const removeImage = (index: number) => {
    if (images.length === 1) {
      toast({ title: C.SELECT_AT_LEAST_ONE_IMAGE, variant: "warning" });
      return;
    }
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const submit = () => {
    if (busy) return;
    if (images.length === 0) {
      toast({ title: C.SELECT_AT_LEAST_ONE_IMAGE, variant: "error" });
      return;
    }
    setBusy(true);
    void new Promise<void>((resolve) => setTimeout(resolve, 400)).then(() => {
      setBusy(false);
      if (isEdit && editing) {
        updateDemoPost(takerId, editing.id, caption, images);
        toast({ title: C.POST_UPDATED, variant: "success" });
        onOpenChange(false);
        onUpdated?.();
      } else {
        const created = createDemoPost(takerId, caption, images);
        toast({ title: C.POST_UPLOAD_QUEUED, variant: "success" });
        onOpenChange(false);
        onCreated?.(created);
      }
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? C.EDIT_POST : C.ACCOUNT_NEW_POST}
      description={C.ACCOUNT_POST_HINT}
      className="max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} loading={busy}>
            {isEdit ? C.SAVE_CHANGES : C.SHARE_POST_ACTION}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Photo source error */}
        {skippedCount !== null && skippedCount > 0 && (
          <div className="rounded-2xl border border-booked/30 bg-booked/10 p-3">
            <p className="text-sm font-semibold text-booked">Some files were skipped</p>
            <p className="mt-0.5 text-sm text-booked/90">{C.PHOTO_SOURCE_ERROR_MESSAGE(skippedCount)}</p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length > 0) void addFiles(files);
            e.target.value = "";
          }}
        />

        {/* Selected images */}
        {images.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-surface-500 dark:text-dark-surface-600">
              {C.SELECTED_COUNT(images.length)}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {images.map((image, index) => (
                <div key={`${image.dataUrl ?? index}-${index}`} className="group relative aspect-square overflow-hidden rounded-xl">
                  <PostImageVisual art={image.art} dataUrl={image.dataUrl} />
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() => removeImage(index)}
                    className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-black/55 text-white opacity-100 transition-opacity"
                  >
                    <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                      <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              ))}
              {images.length < MAX_IMAGES && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-outline-variant text-surface-400 transition-colors hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-300"
                  aria-label="Add another image"
                >
                  <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Add / empty picker */}
        {images.length === 0 && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-outline-variant py-10 text-surface-500 transition-colors hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-300 dark:text-dark-surface-600"
          >
            <svg className="size-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <rect x="3" y="5" width="18" height="14" rx="3" />
              <circle cx="8.5" cy="9.5" r="1.5" />
              <path d="m4 17 4.5-4.5a2 2 0 0 1 2.8 0L15 16" strokeLinecap="round" strokeLinejoin="round" />
              <path d="m13.5 14.5 1.5-1.5a2 2 0 0 1 2.8 0l2.2 2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-sm font-semibold">{C.SELECT_IMAGES_TO_CREATE_POST}</span>
          </button>
        )}

        {images.length > 0 && images.length < MAX_IMAGES && (
          <Button type="button" variant="tonal" size="sm" className="w-fit" onClick={() => fileInputRef.current?.click()}>
            {C.ADD_MORE_IMAGES}
          </Button>
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-foreground">Caption</label>
          <textarea
            rows={3}
            value={caption}
            placeholder={C.WRITE_CAPTION_HINT}
            onChange={(e) => setCaption(e.target.value)}
            className={cn(
              "w-full resize-none rounded-xl border border-outline-variant bg-surface-0 px-3 py-2.5 text-sm text-foreground outline-none transition-colors",
              "placeholder:text-surface-400 focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/25 dark:border-dark-surface-300 dark:bg-dark-surface-0",
            )}
          />
        </div>
      </div>
    </Dialog>
  );
}
