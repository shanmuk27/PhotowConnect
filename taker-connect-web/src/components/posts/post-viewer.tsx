"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  recordPostView,
  togglePostImageLike,
  togglePostLike,
  togglePostSave,
  deleteDemoPost,
  type DemoPost,
  type DemoPostImage,
  type PostArt,
  type PostViewer,
} from "@/lib/posts/demo-posts";
import * as C from "@/lib/posts/copy";

export function formatCompactCount(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(abs >= 100_000_000_000 ? 0 : 1).replace(/\.0$/, "")}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(abs >= 100_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(abs >= 100_000 ? 0 : 1).replace(/\.0$/, "")}K`;
  return String(value);
}

interface PostViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  posts: DemoPost[];
  initialIndex: number;
  takerName: string;
  isOwner: boolean;
  viewer: PostViewer | null;
  onChanged?: () => void;
  onEdit?: (post: DemoPost) => void;
}

export function PostViewer({
  open,
  onOpenChange,
  posts,
  initialIndex,
  takerName,
  isOwner,
  viewer,
  onChanged,
  onEdit,
}: PostViewerProps) {
  const safeIndex = Math.max(0, Math.min(initialIndex, Math.max(posts.length - 1, 0)));
  const post = posts[safeIndex] ?? null;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={post ? takerName : undefined}
      className="max-w-lg overflow-hidden p-0 sm:max-w-lg"
      footer={null}
    >
      <PostViewerBody
        posts={posts}
        initialIndex={safeIndex}
        takerName={takerName}
        isOwner={isOwner}
        viewer={viewer}
        onChanged={onChanged}
        onEdit={onEdit}
        onOpenChange={onOpenChange}
      />
    </Dialog>
  );
}

function PostViewerBody({
  posts,
  initialIndex,
  takerName,
  isOwner,
  viewer,
  onChanged,
  onEdit,
  onOpenChange,
}: {
  posts: DemoPost[];
  initialIndex: number;
  takerName: string;
  isOwner: boolean;
  viewer: PostViewer | null;
  onChanged?: () => void;
  onEdit?: (post: DemoPost) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const [index, setIndex] = React.useState(initialIndex);
  const [imageIndex, setImageIndex] = React.useState(0);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const post = posts[index] ?? null;
  const image = post?.images[imageIndex] ?? null;
  const viewedRef = React.useRef<Set<number>>(new Set());

  React.useEffect(() => {
    if (!post || !viewer || isOwner) return;
    if (viewedRef.current.has(post.id)) return;
    viewedRef.current.add(post.id);
    recordPostView(post.id, viewer);
  }, [post, viewer, isOwner]);

  const requireAuth = (message: string): boolean => {
    if (viewer) return true;
    toast({ title: message, variant: "default" });
    return false;
  };

  const onTogglePostLike = () => {
    if (!post || !viewer) {
      requireAuth(C.SIGN_IN_LIKE_IMAGES);
      return;
    }
    if (isOwner) {
      toast({ title: C.CANNOT_LIKE_OWN_IMAGE, variant: "default" });
      return;
    }
    togglePostLike(post.id, viewer, !post.viewerHasLiked);
    onChanged?.();
  };

  const onToggleImageLike = () => {
    if (!post || !image || !viewer) {
      requireAuth(C.SIGN_IN_LIKE_IMAGES);
      return;
    }
    if (isOwner) {
      toast({ title: C.CANNOT_LIKE_OWN_IMAGE, variant: "default" });
      return;
    }
    togglePostImageLike(image.id, viewer, !image.viewerHasLiked);
    onChanged?.();
  };

  const onToggleSave = () => {
    if (!post || !viewer) {
      requireAuth(C.SIGN_IN_SAVE_POSTS);
      return;
    }
    if (isOwner) {
      toast({ title: C.CANNOT_SAVE_OWN_POST, variant: "default" });
      return;
    }
    togglePostSave(post.id, viewer, !post.viewerHasSaved);
    toast({ title: post.viewerHasSaved ? C.POST_REMOVED_SAVED_TOAST : C.POST_SAVED_TOAST, variant: "success" });
    onChanged?.();
  };

  const onShare = async () => {
    if (!post) return;
    const text = post.caption ?? `${takerName}'s post on ${C.APP_NAME}`;
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied to clipboard", variant: "success" });
    } catch {
      toast({ title: "Could not copy", variant: "error" });
    }
  };

  const onDownload = async () => {
    if (!post) return;
    if (post.images.length === 0) {
      toast({ title: C.DOWNLOAD_NOT_AVAILABLE, variant: "warning" });
      return;
    }
    if (busy) return;
    setBusy(true);
    toast({ title: C.DOWNLOAD_STARTED, variant: "default" });
    try {
      for (let i = 0; i < post.images.length; i++) {
        const canvas = await renderPostImage(post.images[i]);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!blob) continue;
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `takerconnect_post_${post.id}_${i + 1}.png`;
        anchor.click();
        URL.revokeObjectURL(url);
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      toast({ title: C.DOWNLOAD_COMPLETE, variant: "success" });
    } finally {
      setBusy(false);
    }
  };

  const onDelete = () => {
    if (!post) return;
    deleteDemoPost(post.takerId, post.id);
    setConfirmDelete(false);
    setMenuOpen(false);
    toast({ title: C.POST_DELETED, variant: "success" });
    onChanged?.();
    onOpenChange(false);
  };

  const prev = () => {
    setIndex((i) => Math.max(0, i - 1));
    setImageIndex(0);
  };
  const next = () => {
    setIndex((i) => Math.min(posts.length - 1, i + 1));
    setImageIndex(0);
  };
  const goImage = (step: number) => {
    if (!post) return;
    setImageIndex((i) => (i + step + post.images.length) % post.images.length);
  };

  return (
    <>
      {post && (
        <div className="flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-5 pt-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-orange to-[#f43f5e] text-sm font-bold text-white">
                {takerName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{takerName}</p>
                <p className="text-xs text-surface-500 dark:text-dark-surface-600">
                  {formatCompactCount(post.viewCount)} views
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {posts.length > 1 && (
                <div className="mr-1 flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-label="Previous post"
                    onClick={prev}
                    disabled={index === 0}
                    className="grid size-8 place-items-center rounded-full text-surface-600 transition-colors hover:bg-surface-100 disabled:opacity-40 dark:text-dark-surface-500 dark:hover:bg-dark-surface-100"
                  >
                    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="m15 19-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <span className="px-1 text-xs font-semibold text-surface-500 dark:text-dark-surface-600">
                    {index + 1}/{posts.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next post"
                    onClick={next}
                    disabled={index === posts.length - 1}
                    className="grid size-8 place-items-center rounded-full text-surface-600 transition-colors hover:bg-surface-100 disabled:opacity-40 dark:text-dark-surface-500 dark:hover:bg-dark-surface-100"
                  >
                    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="m9 5 7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              )}
              {isOwner && (
                <div className="relative">
                  <Button type="button" variant="ghost" size="icon" aria-label="Post options" onClick={() => setMenuOpen((v) => !v)}>
                    <svg className="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                      <circle cx="5" cy="12" r="1.8" />
                      <circle cx="12" cy="12" r="1.8" />
                      <circle cx="19" cy="12" r="1.8" />
                    </svg>
                  </Button>
                  {menuOpen && (
                    <div className="absolute right-0 top-11 z-10 w-44 overflow-hidden rounded-2xl border border-outline-variant bg-surface-0 py-1 shadow-xl dark:border-dark-surface-200 dark:bg-dark-surface-0">
                      <MenuRow label={C.EDIT} onClick={() => { setMenuOpen(false); onEdit?.(post); }} />
                      <MenuRow label={C.DOWNLOAD} onClick={() => { setMenuOpen(false); void onDownload(); }} />
                      <MenuRow label={C.DELETE_POST} danger onClick={() => setConfirmDelete(true)} />
                    </div>
                  )}
                </div>
              )}
              <Button type="button" variant="ghost" size="icon" aria-label="Close" onClick={() => onOpenChange(false)}>
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                </svg>
              </Button>
            </div>
          </div>

          {/* Image carousel */}
          <div className="relative mt-4 aspect-square w-full overflow-hidden bg-surface-100 dark:bg-dark-surface-100">
            <PostImageVisual art={image?.art} dataUrl={image?.dataUrl} />
            {post.images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => goImage(-1)}
                  className="absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
                >
                  <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="m15 19-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => goImage(1)}
                  className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
                >
                  <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="m9 5 7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
                  {post.images.map((img, i) => (
                    <span
                      key={img.id}
                      className={cn("size-1.5 rounded-full transition-colors", i === imageIndex ? "bg-white" : "bg-white/50")}
                    />
                  ))}
                </div>
              </>
            )}
            {image && (
              <button
                type="button"
                aria-label={image.viewerHasLiked ? "Unlike image" : "Like image"}
                onClick={onToggleImageLike}
                className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-black/60"
              >
                <HeartIcon filled={image.viewerHasLiked} className={cn("size-4", image.viewerHasLiked && "text-booked")} />
                {formatCompactCount(image.likeCount)}
              </button>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 px-5 pt-4">
            <Button type="button" variant="ghost" size="icon" aria-label={post.viewerHasLiked ? "Unlike post" : "Like post"} onClick={onTogglePostLike}>
              <HeartIcon filled={post.viewerHasLiked} className={cn("size-6", post.viewerHasLiked && "text-booked")} />
            </Button>
            <span className="text-sm font-semibold tabular-nums text-foreground">{formatCompactCount(post.likeCount)}</span>
            <div className="flex-1" />
            <Button type="button" variant="ghost" size="icon" aria-label={post.viewerHasSaved ? "Remove saved post" : "Save post"} onClick={onToggleSave}>
              <svg
                className={cn("size-6", post.viewerHasSaved ? "text-brand-orange" : "text-surface-600 dark:text-dark-surface-500")}
                viewBox="0 0 24 24"
                fill={post.viewerHasSaved ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden
              >
                <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Share post" onClick={onShare}>
              <svg className="size-5.5 text-surface-600 dark:text-dark-surface-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M12 3v13M7 8l5-5 5 5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" strokeLinecap="round" />
              </svg>
            </Button>
          </div>

          {/* Caption */}
          <div className="px-5 pb-6 pt-3">
            <p className="text-sm leading-relaxed text-foreground">
              <span className="font-bold">{takerName}</span> {post.caption ?? ""}
            </p>
            <p className="mt-2 text-xs text-surface-400 dark:text-dark-surface-500">{post.createdAt}</p>
          </div>
        </div>
      )}

      <DeleteConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete} onConfirm={onDelete} />
    </>
  );
}

function MenuRow({ label, onClick, danger }: { label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center px-4 py-2.5 text-left text-sm font-semibold transition-colors hover:bg-surface-100 dark:hover:bg-dark-surface-100",
        danger ? "text-booked" : "text-foreground",
      )}
    >
      {label}
    </button>
  );
}

function DeleteConfirmDialog({ open, onOpenChange, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.DELETE_POST}
      className="max-w-sm"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" variant="danger" onClick={onConfirm}>
            {C.DELETE}
          </Button>
        </>
      }
    >
      <p className="text-sm text-surface-500 dark:text-dark-surface-600">{C.DELETE_POST_MESSAGE}</p>
    </Dialog>
  );
}

function HeartIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden>
      <path
        d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Post image rendering + watermark                                     */
/* ------------------------------------------------------------------ */

export function PostImageVisual({ art, dataUrl, className }: { art?: PostArt | null; dataUrl?: string | null; className?: string }) {
  if (dataUrl) {
    return <div className={cn("size-full bg-cover bg-center", className)} style={{ backgroundImage: `url(${dataUrl})` }} aria-hidden />;
  }
  if (!art) return null;
  return (
    <div className={cn("grid size-full place-items-center", className)} style={{ background: art.gradient }} aria-hidden>
      <span className="text-6xl drop-shadow">{art.emoji}</span>
    </div>
  );
}

function parseGradient(gradient: string): { angle: number; colors: [string, string] } | null {
  const match = /linear-gradient\(\s*([\d.]+)deg\s*,\s*(#[0-9a-fA-F]{3,8})\s*,\s*(#[0-9a-fA-F]{3,8})\s*\)/.exec(gradient);
  if (!match) return null;
  return { angle: Number(match[1]), colors: [match[2]!, match[3]!] };
}

export async function renderPostImage(image: DemoPostImage): Promise<HTMLCanvasElement> {
  const size = 800;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  if (image.dataUrl) {
    const src = image.dataUrl;
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = src;
    });
  } else {
    const parsed = parseGradient(image.art.gradient);
    if (parsed) {
      const rad = (parsed.angle * Math.PI) / 180;
      const x = size / 2 + (size / 2) * Math.cos(rad);
      const y = size / 2 + (size / 2) * Math.sin(rad);
      const gradient = ctx.createLinearGradient(size / 2 - x, size / 2 - y, size / 2 + x, size / 2 + y);
      gradient.addColorStop(0, parsed.colors[0]);
      gradient.addColorStop(1, parsed.colors[1]);
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = "#7c3aed";
    }
    ctx.fillRect(0, 0, size, size);
    ctx.font = "240px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(image.art.emoji, size / 2, size / 2 + 8);
  }

  const stamp = `${C.APP_NAME} - ${new Date().toISOString().slice(0, 16).replace("T", " ")}`;
  const textSize = 28;
  ctx.font = `bold ${textSize}px sans-serif`;
  const metrics = ctx.measureText(stamp);
  const padding = 14;
  const left = size - metrics.width - padding * 2 - padding * 1.2;
  const top = size - textSize - padding * 2 - padding * 1.2;
  ctx.fillStyle = "rgba(0,0,0,0.36)";
  ctx.beginPath();
  ctx.roundRect(left, top, size - padding * 1.2 - left, size - padding * 1.2 - top, padding);
  ctx.fill();
  ctx.shadowColor = "rgba(0,0,0,0.63)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1.5;
  ctx.fillStyle = "#ffffff";
  ctx.fillText(stamp, left + padding, size - padding * 1.2 - padding);
  return canvas;
}
