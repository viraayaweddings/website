"use client";

/**
 * The venue gallery editor: pictures grouped under the page's gallery tabs
 * (Resort View / Room View / Activity View), with bulk upload into a tab or of
 * a whole hotel folder whose sub-folders name the tabs.
 *
 * Uploads are shrunk in the browser first (compress-image.ts), then go to the
 * media library one at a time through the same endpoint as the library's own
 * uploader, so a rejected file does not take the rest of the batch with it.
 *
 * Nothing is saved here: the rows post with the venue form as
 * gallery_image_N / gallery_caption_N / gallery_category_N, numbered in the
 * order shown, and the venue's Save writes them.
 */

import { useEffect, useRef, useState } from "react";
import { MAX_FORM_ROWS } from "@/worker/admin/form-rows";
import {
  GALLERY_CATEGORIES,
  categoryFromFolderName,
  toGalleryCategory,
  type GalleryCategory,
} from "@/worker/site/gallery-categories";
import { compressImage } from "../_lib/compress-image";
import { adminCsrfHeader } from "../_lib/csrf-fetch";
import { Spinner } from "./FormControls";
import { Icon } from "./icons";
import { MediaPicker } from "./MediaPicker";
import { formatBytes } from "./ui";

export interface GalleryRowInput {
  image: string;
  caption: string;
  category?: string;
}

interface Row {
  key: number;
  image: string;
  caption: string;
  category: GalleryCategory | "";
}

const IMAGE_FILE = /\.(jpe?g|png|webp|avif)$/i;

const SECTIONS: { id: GalleryCategory | ""; label: string }[] = [
  ...GALLERY_CATEGORIES.map(({ id, label }) => ({ id, label })),
  { id: "", label: "No tab" },
];

let nextKey = 1;

export function GalleryEditor({ initial }: { initial: GalleryRowInput[] }) {
  const [rows, setRows] = useState<Row[]>(() =>
    initial.map((item) => ({
      key: nextKey++,
      image: item.image,
      caption: item.caption,
      category: toGalleryCategory(item.category) ?? "",
    })),
  );
  const [progress, setProgress] = useState<{ done: number; total: number; saved: number } | null>(null);
  const [failures, setFailures] = useState<string[]>([]);
  const anchor = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  // Not a React prop: TypeScript's DOM types do not know it.
  useEffect(() => {
    folderInput.current?.setAttribute("webkitdirectory", "");
  }, []);

  /** Tells the form's unsaved-changes guard that something changed. */
  const touch = () => anchor.current?.dispatchEvent(new Event("change", { bubbles: true }));

  const update = (key: number, patch: Partial<Row>) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    touch();
  };

  const remove = (key: number) => {
    setRows((current) => current.filter((row) => row.key !== key));
    touch();
  };

  const addEmpty = (category: Row["category"]) => {
    setRows((current) => [...current, { key: nextKey++, image: "", caption: "", category }]);
  };

  const clearAll = () => {
    if (!rows.length) return;
    if (!window.confirm("Remove every picture from this gallery? Nothing changes on the site until you save.")) return;
    setRows([]);
    touch();
  };

  /** Shrinks and uploads each file, adding a row for every one that lands. */
  const upload = async (files: { file: File; category: Row["category"] }[]) => {
    const problems: string[] = [];
    const images = files.filter(({ file }) => {
      if (IMAGE_FILE.test(file.name) || file.type.startsWith("image/")) return true;
      if (!file.name.startsWith(".")) problems.push(`${file.name}: not an image, skipped`);
      return false;
    });
    if (!images.length) {
      setFailures(problems.length ? problems : ["No images found."]);
      return;
    }

    setFailures([]);
    let saved = 0;
    setProgress({ done: 0, total: images.length, saved });

    for (const [index, { file, category }] of images.entries()) {
      try {
        const small = await compressImage(file);
        saved += Math.max(0, file.size - small.size);
        const body = new FormData();
        body.append("file", small);
        const response = await fetch("/admin/media/upload", {
          method: "POST",
          body,
          headers: adminCsrfHeader(),
        });
        const result = (await response.json()) as { url?: string; error?: string };
        if (!response.ok || !result.url) {
          problems.push(`${file.name}: ${result.error || "upload failed"}`);
        } else {
          const url = result.url;
          setRows((current) => [...current, { key: nextKey++, image: url, caption: "", category }]);
        }
      } catch {
        problems.push(`${file.name}: upload failed`);
      }
      setProgress({ done: index + 1, total: images.length, saved });
    }

    setFailures(problems);
    setProgress(null);
    touch();
  };

  const uploadFolder = (list: FileList | null) => {
    const files = [...(list ?? [])]
      .map((file) => {
        const parts = (file.webkitRelativePath || file.name).split("/");
        const folder = parts.length > 1 ? parts[parts.length - 2] : "";
        return { file, category: (categoryFromFolderName(folder) ?? "") as Row["category"], path: parts.join("/") };
      })
      .sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
    void upload(files);
  };

  const busy = progress !== null;
  // Numbered in the order shown, which is the order the page shows them in.
  const ordered = SECTIONS.flatMap((section) => rows.filter((row) => row.category === section.id));
  const indexOf = new Map(ordered.map((row, index) => [row.key, index]));
  const filled = rows.filter((row) => row.image).length;

  return (
    <div className="vw-card-pad space-y-5">
      <input ref={anchor} type="hidden" aria-hidden="true" />

      <div
        className="flex flex-wrap items-center gap-2 rounded-[10px] border p-3"
        style={{ borderColor: "var(--line)", background: "var(--surface-2)" }}
      >
        <label className={`vw-btn vw-btn-secondary vw-btn-sm ${busy ? "pointer-events-none opacity-60" : ""}`}>
          <Icon name="upload" size={13} />
          Upload a hotel folder
          <input
            ref={folderInput}
            type="file"
            multiple
            className="hidden"
            disabled={busy}
            onChange={(event) => {
              uploadFolder(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
        <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={clearAll} disabled={busy || !rows.length}>
          <Icon name="trash" size={13} />
          Remove all pictures
        </button>
        <span className="text-xs" style={{ color: "var(--ink-faint)" }}>
          Pick the hotel&apos;s folder: pictures in its &ldquo;Resort View&rdquo;, &ldquo;Room View&rdquo; and
          &ldquo;Activity View&rdquo; folders go under those tabs. Photos are resized to 1600px and compressed
          before upload.
        </span>
      </div>

      {busy ? (
        <p className="flex items-center gap-2 text-sm" role="status" style={{ color: "var(--ink)" }}>
          <Spinner />
          Compressing and uploading {progress.done + 1 > progress.total ? progress.total : progress.done + 1} of{" "}
          {progress.total}… ({formatBytes(progress.saved)} saved so far)
        </p>
      ) : null}

      {failures.length ? (
        <ul className="space-y-1 text-xs" style={{ color: "var(--bad)" }} role="alert">
          {failures.map((failure) => (
            <li key={failure}>{failure}</li>
          ))}
        </ul>
      ) : null}

      {ordered.length > MAX_FORM_ROWS ? (
        <p className="text-sm" style={{ color: "var(--bad)" }} role="alert">
          A gallery can hold at most {MAX_FORM_ROWS} pictures; this one has {ordered.length}. Remove some before saving.
        </p>
      ) : null}

      {SECTIONS.map((section) => {
        const sectionRows = rows.filter((row) => row.category === section.id);
        // The "No tab" section only appears when something is in it.
        if (section.id === "" && !sectionRows.length) return null;

        return (
          <section key={section.id || "none"} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold" style={{ color: "var(--ink)" }}>
                {section.label}{" "}
                <span className="font-normal" style={{ color: "var(--ink-faint)" }}>
                  ({sectionRows.filter((row) => row.image).length})
                </span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {section.id ? (
                  <label className={`vw-btn vw-btn-secondary vw-btn-sm ${busy ? "pointer-events-none opacity-60" : ""}`}>
                    <Icon name="upload" size={13} />
                    Upload photos
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      disabled={busy}
                      onChange={(event) => {
                        const category = section.id;
                        void upload([...(event.target.files ?? [])].map((file) => ({ file, category })));
                        event.target.value = "";
                      }}
                    />
                  </label>
                ) : null}
                <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => addEmpty(section.id)}>
                  <Icon name="plus" size={13} />
                  Add from library
                </button>
              </div>
            </div>

            {section.id === "" ? (
              <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                Pictures without a tab show under the first tab. If no picture has a tab, the page keeps its single
                &ldquo;Photo Gallery&rdquo;.
              </p>
            ) : null}

            {sectionRows.map((row) => {
              const index = indexOf.get(row.key)!;
              return (
                <div
                  key={row.key}
                  className="grid gap-3 rounded-[10px] border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                  style={{ borderColor: "var(--line)", background: "var(--surface-2)" }}
                >
                  <MediaPicker
                    label={`Picture ${index + 1}`}
                    name={`gallery_image_${index}`}
                    defaultValue={row.image}
                    shape="wide"
                    onChange={(image) => update(row.key, { image })}
                  />
                  <div className="space-y-3">
                    <label className="block">
                      <span className="vw-label">Caption</span>
                      <input
                        className="vw-input"
                        name={`gallery_caption_${index}`}
                        value={row.caption}
                        maxLength={300}
                        onChange={(event) => update(row.key, { caption: event.target.value })}
                      />
                      <span className="vw-hint">Shown in the lightbox. Defaults to the venue name.</span>
                    </label>
                    <label className="block">
                      <span className="vw-label">Tab</span>
                      <select
                        className="vw-select"
                        name={`gallery_category_${index}`}
                        value={row.category}
                        onChange={(event) =>
                          update(row.key, { category: (toGalleryCategory(event.target.value) ?? "") as Row["category"] })
                        }
                      >
                        {SECTIONS.map((option) => (
                          <option key={option.id || "none"} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="vw-btn vw-btn-ghost vw-btn-sm"
                      onClick={() => remove(row.key)}
                      aria-label={`Remove picture ${index + 1}`}
                    >
                      <Icon name="close" size={13} />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}

            {section.id && !sectionRows.length ? (
              <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
                No pictures. This tab is hidden on the page while it is empty.
              </p>
            ) : null}
          </section>
        );
      })}

      <p className="text-xs" style={{ color: "var(--ink-faint)" }}>
        {filled} picture{filled === 1 ? "" : "s"}. Changes go live when you save the venue.
      </p>
    </div>
  );
}
