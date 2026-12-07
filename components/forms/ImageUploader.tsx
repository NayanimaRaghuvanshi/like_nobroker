"use client";
import { useRef, useState } from "react";
import { GripVertical, ImagePlus, Loader2, X } from "lucide-react";
import { PHOTO_LABELS } from "@/lib/constants";
import { toast } from "@/components/shared/Toast";
import { cn } from "@/lib/utils";

export interface UploadedPhoto { url: string; label?: string }
interface Pending { key: string; preview: string; progress: number }

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Client-side compression: downscale to ≤1920px and re-encode as WebP (~0.8). */
export async function compressImage(file: File, maxDim = 1920, quality = 0.8): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.\w+$/, ".webp"), { type: "image/webp" });
}

let directUpload: Promise<boolean> | null = null;
function canUploadDirect() {
  directUpload ??= fetch("/api/upload/token").then((r) => r.json()).then((d) => !!d.direct).catch(() => false);
  return directUpload;
}

/**
 * Upload a file and resolve to its URL. Goes straight to Vercel Blob when the server has it
 * configured (no size limit from the serverless function), otherwise through our upload API.
 */
export async function uploadWithProgress(url: string, file: File, onProgress: (pct: number) => void) {
  if (await canUploadDirect()) {
    const { upload } = await import("@vercel/blob/client");
    const kind = url.includes("video") ? "video" : "image";
    const ext = file.name.split(".").pop() || file.type.split("/")[1] || "bin";
    try {
      const blob = await upload(`${kind}s/${Date.now()}.${ext}`, file, {
        access: "public",
        handleUploadUrl: "/api/upload/token",
        clientPayload: kind,
        contentType: file.type,
        onUploadProgress: ({ percentage }) => onProgress(Math.round(percentage)),
      });
      return blob.url;
    } catch (e) {
      throw new Error((e as Error).message.replace(/^Vercel Blob: /, "") || "Upload failed");
    }
  }
  return uploadViaApi(url, file, onProgress);
}

/** Upload through our API with progress (fetch has no upload progress, so XHR). */
function uploadViaApi(url: string, file: File, onProgress: (pct: number) => void) {
  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd = new FormData();
    fd.append("file", file);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      const data = JSON.parse(xhr.responseText || "{}");
      if (xhr.status >= 200 && xhr.status < 300) resolve(data.url);
      else reject(new Error(data.error ?? "Upload failed"));
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.open("POST", url);
    xhr.send(fd);
  });
}

export function ImageUploader({ value, onChange, max = 20, min = 5, error }: {
  value: UploadedPhoto[]; onChange: (v: UploadedPhoto[]) => void; max?: number; min?: number; error?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [over, setOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const latest = useRef(value);
  latest.current = value;

  async function addFiles(files: FileList | File[]) {
    const room = max - latest.current.length - pending.length;
    const list = Array.from(files);
    if (list.length > room) toast(`You can add ${Math.max(0, room)} more photo${room === 1 ? "" : "s"} (max ${max})`, "info");
    for (const f of list.slice(0, Math.max(0, room))) {
      if (!TYPES.includes(f.type)) { toast(`${f.name}: only JPEG, PNG or WebP`, "error"); continue; }
      if (f.size > MAX_BYTES) { toast(`${f.name} is larger than 5MB`, "error"); continue; }
      const key = crypto.randomUUID();
      const preview = URL.createObjectURL(f);
      setPending((p) => [...p, { key, preview, progress: 0 }]);
      void (async () => {
        try {
          const compressed = await compressImage(f).catch(() => f);
          const url = await uploadWithProgress("/api/upload/image", compressed, (progress) =>
            setPending((p) => p.map((x) => (x.key === key ? { ...x, progress } : x))));
          const label = PHOTO_LABELS[latest.current.length % PHOTO_LABELS.length];
          onChange([...latest.current, { url, label }]);
        } catch (e) {
          toast((e as Error).message, "error");
        } finally {
          setPending((p) => p.filter((x) => x.key !== key));
          URL.revokeObjectURL(preview);
        }
      })();
    }
  }

  function move(from: number, to: number) {
    if (from === to) return;
    const next = value.slice();
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    onChange(next);
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); if (dragIndex == null) setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files); }}
        className={cn("cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors hover:border-primary hover:bg-primary-light/30", over ? "border-primary bg-primary-light/40" : error ? "border-error" : "border-border")}
      >
        <ImagePlus className="mx-auto h-10 w-10 text-primary" />
        <p className="mt-3 font-medium">Drag &amp; drop photos here, or <span className="text-primary underline">browse</span></p>
        <p className="mt-1 text-xs text-text-secondary">JPEG, PNG or WebP • up to 5MB each • {min}–{max} photos</p>
        <input ref={input} type="file" accept={TYPES.join(",")} multiple hidden onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ""; }} />
      </div>
      {error && <p className="error-text">{error}</p>}

      {(value.length > 0 || pending.length > 0) && (
        <>
          <p className="mt-4 text-xs text-text-secondary">{value.length} photo{value.length === 1 ? "" : "s"} added • drag to reorder — the first photo is the cover</p>
          <ul className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-3">
            {value.map((p, i) => (
              <li
                key={p.url}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => { e.preventDefault(); if (dragIndex != null && dragIndex !== i) { move(dragIndex, i); setDragIndex(i); } }}
                onDragEnd={() => setDragIndex(null)}
                className={cn("group overflow-hidden rounded-lg border border-border bg-surface", dragIndex === i && "opacity-50")}
              >
                <div className="relative aspect-[4/3]">
                  <img src={p.url} alt={p.label ?? `Photo ${i + 1}`} className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-2 top-2 rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-white">COVER</span>}
                  <span className="absolute bottom-2 left-2 cursor-grab rounded bg-white/90 p-1 text-text-secondary" aria-hidden><GripVertical className="h-4 w-4" /></span>
                  <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={`Remove photo ${i + 1}`} className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-error">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <select aria-label={`Label for photo ${i + 1}`} value={p.label ?? ""} onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} className="w-full border-t border-border bg-transparent px-2 py-1.5 text-xs outline-none">
                  <option value="">Add label…</option>
                  {PHOTO_LABELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </li>
            ))}
            {pending.map((p) => (
              <li key={p.key} className="overflow-hidden rounded-lg border border-border">
                <div className="relative aspect-[4/3]">
                  <img src={p.preview} alt="" className="h-full w-full object-cover opacity-60" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <div className="h-1.5 w-3/4 overflow-hidden rounded-full bg-white/80"><div className="h-full bg-primary transition-all" style={{ width: `${p.progress}%` }} /></div>
                  </div>
                </div>
                <div className="px-2 py-1.5 text-xs text-text-secondary">Uploading {p.progress}%</div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
