export const ADMIN_MANAGED_CONTENT_TYPES = [
  'character',
  'book',
  'adventure',
  'trailWaypoint',
  'narrativeMilestone',
  'mentionedCuriosity',
  'wallpaper',
  'universeRoadmapItem',
  'collaboration',
  'siteSettings',
] as const;

export type AdminManagedContentType = (typeof ADMIN_MANAGED_CONTENT_TYPES)[number];
export type ContentLifecycleStatus = 'draft' | 'published' | 'archived';

export interface ManagedContentEntry {
  contentType: AdminManagedContentType;
  contentId: string;
  slug: string | null;
  payload: Record<string, unknown>;
  sortOrder: number;
  status?: ContentLifecycleStatus;
  isPublished: boolean;
  isDeleted: boolean;
  deletedAt?: string | null;
  updatedAt: string;
}
