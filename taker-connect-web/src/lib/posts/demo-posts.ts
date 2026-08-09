/**
 * Demo-only posts store for the profile tabs milestone. Mirrors the mobile
 * app's TakerPost model + TakerPostsViewModel + PendingPostStore but persists
 * viewer state (likes / saves / views) and the current user's uploaded posts
 * to localStorage. No backend involved.
 */
import { allTakers } from "@/lib/data/takers";

export interface PostArt {
  gradient: string;
  emoji: string;
}

export interface DemoPostImage {
  id: number;
  postId: number;
  art: PostArt;
  dataUrl?: string | null;
  likeCount: number;
  viewerHasLiked: boolean;
}

export interface DemoPost {
  id: number;
  takerId: number;
  caption?: string | null;
  likeCount: number;
  viewCount: number;
  viewerHasLiked: boolean;
  viewerHasSaved: boolean;
  createdAt: string;
  uploading?: boolean;
  images: DemoPostImage[];
}

export interface PostViewer {
  role: string;
  id: number;
}

const ARTS: PostArt[] = [
  { gradient: "linear-gradient(135deg,#7c3aed,#db2777)", emoji: "💍" },
  { gradient: "linear-gradient(135deg,#0ea5e9,#6366f1)", emoji: "🎉" },
  { gradient: "linear-gradient(135deg,#f97316,#f43f5e)", emoji: "📸" },
  { gradient: "linear-gradient(135deg,#059669,#0ea5e9)", emoji: "🤵" },
  { gradient: "linear-gradient(135deg,#f59e0b,#ef4444)", emoji: "💐" },
  { gradient: "linear-gradient(135deg,#8b5cf6,#06b6d4)", emoji: "🏞️" },
  { gradient: "linear-gradient(135deg,#ec4899,#f97316)", emoji: "✨" },
  { gradient: "linear-gradient(135deg,#22c55e,#84cc16)", emoji: "🎬" },
  { gradient: "linear-gradient(135deg,#f43f5e,#f59e0b)", emoji: "🌇" },
  { gradient: "linear-gradient(135deg,#6366f1,#22d3ee)", emoji: "👰" },
];

const CAPTIONS = [
  "Golden hour magic from a recent wedding. 💍",
  "Studio session gone right. ✨",
  "Candid moments that tell the whole story.",
  "Portraits with natural light — no edits needed.",
  "Behind the scenes from yesterday's shoot.",
  "Fresh edits, fresh looks. 📸",
  "Celebrating another happy couple!",
  "Monsoon shoot vibes 🌧️",
];

function seeded(seed: number): () => number {
  let s = (Math.abs(seed) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function isoDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------ */
/* Seed generation (deterministic per taker)                            */
/* ------------------------------------------------------------------ */

function generateSeededPosts(takerId: number): DemoPost[] {
  const r = seeded(takerId * 7919 + 13);
  const count = 3 + Math.floor(r() * 4);
  const posts: DemoPost[] = [];
  for (let i = 0; i < count; i++) {
    const postId = takerId * 1000 + i + 1;
    const imageCount = 1 + Math.floor(r() * 3);
    const artOffset = Math.floor(r() * ARTS.length);
    const images = Array.from({ length: imageCount }, (_, k) => {
      const art = ARTS[(artOffset + k) % ARTS.length]!;
      return {
        id: postId * 10 + k + 1,
        postId,
        art,
        likeCount: 8 + Math.floor(r() * 140),
        viewerHasLiked: false,
      };
    });
    posts.push({
      id: postId,
      takerId,
      caption: i === 0 ? CAPTIONS[Math.floor(r() * CAPTIONS.length)] : undefined,
      likeCount: images.reduce((sum, img) => sum + img.likeCount, 0),
      viewCount: 60 + Math.floor(r() * 900),
      viewerHasLiked: false,
      viewerHasSaved: false,
      createdAt: isoDaysAgo((i + 1) * (7 + Math.floor(r() * 24))),
      images,
    });
  }
  return posts;
}

/* ------------------------------------------------------------------ */
/* localStorage keys                                                    */
/* ------------------------------------------------------------------ */

const userPostsKey = (takerId: number) => `pc_demo_posts_user_${takerId}`;
const deletedKey = (takerId: number) => `pc_demo_posts_deleted_${takerId}`;
const postLikesKey = (viewer: PostViewer) => `pc_demo_posts_likes_${viewer.role}_${viewer.id}`;
const imageLikesKey = (viewer: PostViewer) => `pc_demo_posts_image_likes_${viewer.role}_${viewer.id}`;
const savesKey = (viewer: PostViewer) => `pc_demo_posts_saves_${viewer.role}_${viewer.id}`;
const viewsKey = (viewer: PostViewer) => `pc_demo_posts_views_${viewer.role}_${viewer.id}`;

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full; keep in-memory only
  }
}

function loadUserPosts(takerId: number): DemoPost[] {
  return readJson<DemoPost[]>(userPostsKey(takerId)) ?? [];
}

function saveUserPosts(takerId: number, posts: DemoPost[]) {
  writeJson(userPostsKey(takerId), posts);
}

function loadDeleted(takerId: number): Set<number> {
  return new Set(readJson<number[]>(deletedKey(takerId)) ?? []);
}

function loadLikes(viewer: PostViewer): Record<number, boolean> {
  return readJson<Record<number, boolean>>(postLikesKey(viewer)) ?? {};
}

function loadImageLikes(viewer: PostViewer): Record<number, boolean> {
  return readJson<Record<number, boolean>>(imageLikesKey(viewer)) ?? {};
}

function loadSaves(viewer: PostViewer): Record<number, boolean> {
  return readJson<Record<number, boolean>>(savesKey(viewer)) ?? {};
}

function loadViews(viewer: PostViewer): Record<number, number> {
  return readJson<Record<number, number>>(viewsKey(viewer)) ?? {};
}

/* ------------------------------------------------------------------ */
/* Viewer state application                                             */
/* ------------------------------------------------------------------ */

function applyViewerState(post: DemoPost, viewer: PostViewer | null): DemoPost {
  const likes = viewer ? loadLikes(viewer) : {};
  const imageLikes = viewer ? loadImageLikes(viewer) : {};
  const saves = viewer ? loadSaves(viewer) : {};
  const views = viewer ? loadViews(viewer) : {};
  const postLiked = viewer ? !!likes[post.id] : false;
  return {
    ...post,
    likeCount: post.likeCount + (postLiked ? 1 : 0),
    viewCount: post.viewCount + (viewer ? views[post.id] ?? 0 : 0),
    viewerHasLiked: postLiked,
    viewerHasSaved: viewer ? !!saves[post.id] : false,
    images: post.images.map((image) => {
      const liked = viewer ? !!imageLikes[image.id] : false;
      return { ...image, likeCount: image.likeCount + (liked ? 1 : 0), viewerHasLiked: liked };
    }),
  };
}

function applyViewerStateToAll(posts: DemoPost[], viewer: PostViewer | null): DemoPost[] {
  return posts.map((post) => applyViewerState(post, viewer));
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export function getPostsForTaker(takerId: number, viewer: PostViewer | null): DemoPost[] {
  const userPosts = loadUserPosts(takerId);
  const deleted = loadDeleted(takerId);
  const seededPosts = generateSeededPosts(takerId).filter((post) => !deleted.has(post.id));
  const combined = [...userPosts, ...seededPosts].sort((a, b) => {
    if (!!a.uploading !== !!b.uploading) return a.uploading ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt) || b.id - a.id;
  });
  return applyViewerStateToAll(combined, viewer);
}

function allTakerIds(): number[] {
  const ids = allTakers.map((t) => t.id);
  return Array.from(new Set(ids));
}

export function getSavedPosts(viewer: PostViewer): DemoPost[] {
  const saves = loadSaves(viewer);
  const ids = Object.keys(saves).filter((key) => saves[Number(key)]).map(Number);
  return collectPosts(ids).map((post) => applyViewerState(post, viewer));
}

export function getLikedPosts(viewer: PostViewer): DemoPost[] {
  const likes = loadLikes(viewer);
  const ids = Object.keys(likes).filter((key) => likes[Number(key)]).map(Number);
  return collectPosts(ids).map((post) => applyViewerState(post, viewer));
}

function collectPosts(postIds: number[]): DemoPost[] {
  const byId = new Map<number, DemoPost>();
  for (const takerId of allTakerIds()) {
    for (const post of loadUserPosts(takerId)) {
      byId.set(post.id, post);
    }
    for (const post of generateSeededPosts(takerId)) {
      byId.set(post.id, post);
    }
  }
  return postIds
    .map((id) => byId.get(id))
    .filter((post): post is DemoPost => Boolean(post))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
}

export function getPostById(postId: number, viewer: PostViewer | null): DemoPost | undefined {
  const found = collectPosts([postId])[0];
  return found ? applyViewerState(found, viewer) : undefined;
}

export function getTakerName(takerId: number): string {
  const taker = allTakers.find((t) => t.id === takerId);
  return taker?.name ?? `Creator #${takerId}`;
}

/* ------------------------------------------------------------------ */
/* Mutations                                                           */
/* ------------------------------------------------------------------ */

export function togglePostLike(postId: number, viewer: PostViewer, like: boolean) {
  const likes = loadLikes(viewer);
  if (like) likes[postId] = true;
  else delete likes[postId];
  writeJson(postLikesKey(viewer), likes);
}

export function togglePostImageLike(imageId: number, viewer: PostViewer, like: boolean) {
  const likes = loadImageLikes(viewer);
  if (like) likes[imageId] = true;
  else delete likes[imageId];
  writeJson(imageLikesKey(viewer), likes);
}

export function togglePostSave(postId: number, viewer: PostViewer, save: boolean) {
  const saves = loadSaves(viewer);
  if (save) saves[postId] = true;
  else delete saves[postId];
  writeJson(savesKey(viewer), saves);
}

export function recordPostView(postId: number, viewer: PostViewer) {
  const views = loadViews(viewer);
  views[postId] = (views[postId] ?? 0) + 1;
  writeJson(viewsKey(viewer), views);
}

let localPostSeq = -1;

export interface NewPostImage {
  dataUrl?: string | null;
  art: PostArt;
}

export function createDemoPost(takerId: number, caption: string | null, images: NewPostImage[]): DemoPost {
  const postId = localPostSeq--;
  const now = new Date();
  const createdAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate(),
  ).padStart(2, "0")}`;
  const post: DemoPost = {
    id: postId,
    takerId,
    caption: caption?.trim() || null,
    likeCount: 0,
    viewCount: 0,
    viewerHasLiked: false,
    viewerHasSaved: false,
    createdAt,
    uploading: true,
    images: images.map((image, index) => ({
      id: postId * 10 + index + 1,
      postId,
      art: image.art,
      dataUrl: image.dataUrl,
      likeCount: 0,
      viewerHasLiked: false,
    })),
  };
  const posts = loadUserPosts(takerId);
  posts.push(post);
  saveUserPosts(takerId, posts);
  return post;
}

export function markPostUploaded(postId: number) {
  for (const takerId of allTakerIds()) {
    const posts = loadUserPosts(takerId);
    const next = posts.map((post) => (post.id === postId ? { ...post, uploading: false } : post));
    if (next.some((post, index) => post !== posts[index])) {
      saveUserPosts(takerId, next);
      return;
    }
  }
}

export function updateDemoPost(takerId: number, postId: number, caption: string | null, images: NewPostImage[]) {
  const posts = loadUserPosts(takerId);
  const next = posts.map((post) =>
    post.id === postId
      ? {
          ...post,
          caption: caption?.trim() || null,
          uploading: false,
          images: images.map((image, index) => ({
            id: postId * 10 + index + 1,
            postId,
            art: image.art,
            dataUrl: image.dataUrl,
            likeCount: 0,
            viewerHasLiked: false,
          })),
        }
      : post,
  );
  saveUserPosts(takerId, next);
}

export function deleteDemoPost(takerId: number, postId: number) {
  const posts = loadUserPosts(takerId);
  const next = posts.filter((post) => post.id !== postId);
  if (next.length !== posts.length) {
    saveUserPosts(takerId, next);
    return;
  }
  const deleted = loadDeleted(takerId);
  deleted.add(postId);
  writeJson(deletedKey(takerId), Array.from(deleted));
}

export function isOwnPost(postId: number, takerId: number): boolean {
  const posts = loadUserPosts(takerId);
  return posts.some((post) => post.id === postId);
}

export function pendingUploads(takerId: number): DemoPost[] {
  return loadUserPosts(takerId).filter((post) => post.uploading);
}
