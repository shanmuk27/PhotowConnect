"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { User } from "@/lib/api/types";
import {
  getPostsForTaker,
  getSavedPosts,
  getLikedPosts,
  getTakerName,
  markPostUploaded,
  type DemoPost,
  type PostViewer,
} from "@/lib/posts/demo-posts";
import { PostViewer as PostViewerDialog, PostImageVisual, formatCompactCount } from "@/components/posts/post-viewer";
import { CreatePostDialog } from "@/components/posts/create-post";
import * as C from "@/lib/posts/copy";

type TabKey = "posts" | "saved" | "liked" | "reviews";

interface AccountReview {
  id: number;
  clientName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const REVIEW_CLIENTS = ["Ananya Sharma", "Rohan Gupta", "Kavya Menon", "Aditya Rao", "Pooja Iyer"];
const REVIEW_COMMENTS = [
  "Absolutely loved the shots! Very professional and punctual.",
  "Captured every moment beautifully. Highly recommend.",
  "Great eye for detail and very friendly to work with.",
  "The final album exceeded our expectations. Thank you!",
  "Very responsive and flexible with the schedule.",
];

function seededReviews(actorId: number): AccountReview[] {
  let s = (Math.abs(actorId) % 2147483646) + 1;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const count = 3 + Math.floor(rnd() * 3);
  const offset = Math.floor(rnd() * REVIEW_CLIENTS.length);
  return Array.from({ length: count }, (_, i) => {
    const daysAgo = (i + 1) * (6 + Math.floor(rnd() * 18));
    const date = new Date(Date.now() - daysAgo * 86400000);
    return {
      id: actorId * 1000 + i + 1,
      clientName: REVIEW_CLIENTS[(offset + i) % REVIEW_CLIENTS.length]!,
      rating: 4 + Math.floor(rnd() * 2),
      comment: REVIEW_COMMENTS[(offset + i) % REVIEW_COMMENTS.length]!,
      createdAt: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
    };
  });
}

interface ProfileTabsProps {
  user: User;
}

export function ProfileTabs({ user }: ProfileTabsProps) {
  const isTaker = user.role === "taker";
  const viewer: PostViewer = React.useMemo(() => ({ role: user.role, id: user.id }), [user.role, user.id]);

  const tabs: { key: TabKey; label: string }[] = isTaker
    ? [
        { key: "posts", label: C.ACCOUNT_POSTS },
        { key: "saved", label: C.ACCOUNT_SAVED },
        { key: "liked", label: C.ACCOUNT_LIKED },
        { key: "reviews", label: C.ACCOUNT_REVIEWS },
      ]
    : [
        { key: "saved", label: C.ACCOUNT_SAVED },
        { key: "liked", label: C.ACCOUNT_LIKED },
        { key: "reviews", label: C.ACCOUNT_REVIEWS },
      ];

  const [activeTab, setActiveTab] = React.useState<TabKey>(tabs[0]!.key);
  const [version, setVersion] = React.useState(0);
  const [viewerIndex, setViewerIndex] = React.useState(-1);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createKey, setCreateKey] = React.useState(0);
  const [editing, setEditing] = React.useState<DemoPost | null>(null);

  const posts = React.useMemo(
    () => (isTaker ? getPostsForTaker(user.id, viewer) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isTaker, user.id, version],
  );
  const saved = React.useMemo(() => getSavedPosts(viewer), [viewer]);
  const liked = React.useMemo(() => getLikedPosts(viewer), [viewer]);
  const reviews = React.useMemo(() => seededReviews(user.id), [user.id]);

  const refresh = React.useCallback(() => setVersion((v) => v + 1), []);

  const openCreate = (editingPost: DemoPost | null = null) => {
    setEditing(editingPost);
    setCreateKey((k) => k + 1);
    setCreateOpen(true);
  };

  const handleCreated = (post: DemoPost) => {
    refresh();
    window.setTimeout(() => {
      markPostUploaded(post.id);
      refresh();
    }, 1600);
  };

  const activePosts: DemoPost[] =
    activeTab === "posts" ? posts : activeTab === "saved" ? saved : activeTab === "liked" ? liked : [];
  const viewerPosts = activePosts;
  const viewerTakerName =
    viewerIndex >= 0 && viewerIndex < viewerPosts.length ? getTakerName(viewerPosts[viewerIndex]!.takerId) : user.name;
  const viewerIsOwner =
    viewerIndex >= 0 && viewerIndex < viewerPosts.length ? viewerPosts[viewerIndex]!.takerId === user.id : false;

  return (
    <div className="mt-6">
      {/* Tab bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-surface-100 p-1 dark:bg-dark-surface-100">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
                activeTab === tab.key
                  ? "bg-brand-orange text-white shadow-sm"
                  : "text-surface-600 hover:text-foreground dark:text-dark-surface-500",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {isTaker && (
          <Button type="button" size="sm" data-tour-id="tour-new-post" onClick={() => openCreate(null)}>
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
            {C.ACCOUNT_NEW_POST}
          </Button>
        )}
      </div>

      {/* Grids */}
      {activeTab === "reviews" ? (
        <div className="mt-4 flex flex-col gap-3">
          {reviews.length === 0 && <EmptyState title={C.ACCOUNT_EMPTY_REVIEWS} body={C.ACCOUNT_EMPTY_REVIEWS_BODY} />}
          {reviews.map((review) => (
            <Card key={review.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-orange-light text-base font-bold text-brand-orange dark:bg-brand-orange-dark/20">
                    {review.clientName.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-foreground">{review.clientName}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <StarRating value={review.rating} />
                      <span className="text-xs text-surface-400 dark:text-dark-surface-500">{review.createdAt}</span>
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-surface-600 dark:text-dark-surface-500">{review.comment}</p>
            </Card>
          ))}
        </div>
      ) : (
        <div className="mt-4">
          {activePosts.length === 0 ? (
            <EmptyState
              title={emptyTitle(activeTab)}
              body={emptyBody(activeTab)}
              action={
                activeTab === "posts" ? (
                  <Button type="button" size="sm" className="mt-3" onClick={() => openCreate(null)}>
                    {C.ACCOUNT_NEW_POST}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {activePosts.map((post, index) => (
                <PostGridCard
                  key={post.id}
                  post={post}
                  onClick={() => setViewerIndex(index)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* New / edit post */}
      <CreatePostDialog
        key={`create-${createKey}`}
        open={createOpen}
        onOpenChange={setCreateOpen}
        takerId={user.id}
        editing={editing}
        onCreated={handleCreated}
        onUpdated={refresh}
      />

      {/* Post viewer */}
      <PostViewerDialog
        open={viewerIndex >= 0}
        onOpenChange={(next) => {
          if (!next) setViewerIndex(-1);
        }}
        posts={viewerPosts}
        initialIndex={viewerIndex >= 0 ? viewerIndex : 0}
        takerName={viewerTakerName}
        isOwner={viewerIsOwner}
        viewer={viewer}
        onChanged={refresh}
        onEdit={(post) => openCreate(post)}
      />
    </div>
  );
}

function emptyTitle(tab: TabKey): string {
  switch (tab) {
    case "posts":
      return C.ACCOUNT_EMPTY_POSTS;
    case "saved":
      return C.ACCOUNT_EMPTY_SAVED;
    case "liked":
      return C.ACCOUNT_EMPTY_LIKED;
    default:
      return C.ACCOUNT_EMPTY_REVIEWS;
  }
}

function emptyBody(tab: TabKey): string {
  switch (tab) {
    case "posts":
      return C.ACCOUNT_EMPTY_POSTS_BODY;
    case "saved":
      return C.ACCOUNT_EMPTY_SAVED_BODY;
    case "liked":
      return C.ACCOUNT_EMPTY_LIKED_BODY;
    default:
      return C.ACCOUNT_EMPTY_REVIEWS_BODY;
  }
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-outline-variant px-6 py-12 text-center dark:border-dark-surface-300">
      <span className="grid size-14 place-items-center rounded-full bg-surface-100 text-2xl dark:bg-dark-surface-100">📷</span>
      <p className="mt-1 max-w-sm text-base font-bold text-foreground">{title}</p>
      <p className="max-w-sm text-sm text-surface-500 dark:text-dark-surface-600">{body}</p>
      {action}
    </div>
  );
}

function PostGridCard({ post, onClick }: { post: DemoPost; onClick: () => void }) {
  const cover = post.images[0];
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative aspect-square overflow-hidden rounded-xl"
      aria-label={post.caption ?? "View post"}
    >
      <PostImageVisual art={cover?.art} dataUrl={cover?.dataUrl} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 px-2 pb-1.5 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
        <span className="flex items-center gap-1">
          <HeartIcon />
          {formatCompactCount(post.likeCount)}
        </span>
        <span className="flex items-center gap-1">
          <BookmarkIcon saved={post.viewerHasSaved} />
        </span>
      </div>
      {post.images.length > 1 && (
        <span className="absolute right-1.5 top-1.5 rounded-full bg-black/50 px-1.5 py-0.5 text-[10px] font-bold text-white">
          {post.images.length}
        </span>
      )}
      {post.uploading && (
        <Badge tone="warning" className="absolute left-1.5 top-1.5">
          {C.ACCOUNT_NEW_BADGE}
        </Badge>
      )}
    </button>
  );
}

function HeartIcon() {
  return (
    <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
    </svg>
  );
}

function BookmarkIcon({ saved }: { saved: boolean }) {
  return (
    <svg
      className={cn("size-3.5", saved && "text-brand-orange")}
      viewBox="0 0 24 24"
      fill={saved ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
    >
      <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StarRating({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${value} stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg
          key={i}
          className={cn("size-3.5", i < value ? "text-amber-400" : "text-surface-300 dark:text-dark-surface-300")}
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden
        >
          <path d="M12 2.5 14.9 8.6l6.6.9-4.8 4.7 1.2 6.6L12 17.8l-5.9 3 1.2-6.6L2.5 9.5l6.6-.9L12 2.5Z" />
        </svg>
      ))}
    </span>
  );
}
