/**
 * The tabs a venue's Event Spaces Gallery can be split into, in the order they
 * show on the page.
 *
 * A file of its own, with no imports, because three very different places need
 * it: the schema's gallery type, the public renderer, and the admin's gallery
 * editor, which runs in the browser and must not pull the database schema in.
 */
export const GALLERY_CATEGORIES = [
  { id: "resort", label: "Resort View" },
  { id: "room", label: "Room View" },
  { id: "activity", label: "Activity View" },
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number]["id"];

const IDS = new Set<string>(GALLERY_CATEGORIES.map((category) => category.id));

/** A stored or posted value as a category, or undefined if it is not one. */
export function toGalleryCategory(value: unknown): GalleryCategory | undefined {
  const text = String(value ?? "").trim().toLowerCase();
  return IDS.has(text) ? (text as GalleryCategory) : undefined;
}

/**
 * The category a folder name stands for, for the admin's folder upload:
 * "Resort View", "Room View", "Activity View" and close variants ("Rooms",
 * "activities", "resort-view"). The whole name has to be one of these, so a
 * hotel's own folder ("Taj Corbett Resort And Spa") is never taken for a tab.
 */
export function categoryFromFolderName(name: string): GalleryCategory | undefined {
  const text = name.trim().toLowerCase().replace(/[\s_-]+/g, " ");
  if (/^resorts?( views?)?$/.test(text)) return "resort";
  if (/^rooms?( views?)?$/.test(text)) return "room";
  if (/^(activity|activities)( views?)?$/.test(text)) return "activity";
  return undefined;
}
