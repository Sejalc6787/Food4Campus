"use client";

import { useRef, useState, type ChangeEvent, type DragEvent, useMemo } from "react";
import { Upload, Link2, X, Image as ImageIcon, Monitor, Loader2 } from "lucide-react";
import { api, getApiBaseUrl } from "@/lib/api/client";

const API_ROOT = getApiBaseUrl().replace(/\/api\/v1$/, "");

type UploadMode = "file" | "url";

interface ImageUploadProps {
  /** Field label shown above the component */
  label?: string;
  /** Accepted file types (e.g. "image/*") */
  accept?: string;
  /** Max file size in MB */
  maxSize?: number;
  /** Current image URL (for edit mode / preview) */
  value?: string;
  /** Callback when the image changes — returns a URL string */
  onChange: (url: string) => void;
  /** Callback to clear the image */
  onClear?: () => void;
  /** Error message */
  error?: string;
  /** Hint text below the drop zone */
  hint?: string;
  /** Additional CSS classes */
  className?: string;
  /** Height of the preview area */
  previewHeight?: string;
}

export function ImageUpload({
  label,
  accept = "image/*",
  maxSize = 5,
  value = "",
  onChange,
  onClear,
  error: externalError,
  hint,
  className = "",
  previewHeight = "h-36",
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<UploadMode>(value && !value.startsWith("/") && !value.startsWith("data:") ? "url" : "file");
  const [dragActive, setDragActive] = useState(false);
  const [urlInput, setUrlInput] = useState(value && !value.startsWith("/") && !value.startsWith("data:") ? value : "");
  const [localError, setLocalError] = useState("");
  const [urlError, setUrlError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const error = externalError || localError;

  // ── Helper to get full preview URL ──────────────────────────
  const previewUrl = useMemo(() => {
    if (!value) return "";
    if (value.startsWith("http") || value.startsWith("data:")) return value;
    if (value.startsWith("/")) return `${API_ROOT}${value}`;
    return value;
  }, [value]);

  // ── Local file handlers ─────────────────────────────────────
  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > maxSize * 1024 * 1024) {
      setLocalError(`File exceeds ${maxSize}MB limit`);
      return;
    }
    
    setLocalError("");
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await api.post<{ data: { url: string } }>("/media/upload", formData);
      onChange(res.data.url);
    } catch (err: any) {
      setLocalError(err.message || "Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
  };

  // ── URL handler ─────────────────────────────────────────────
  const applyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setLocalError("Please enter a URL");
      return;
    }
    try {
      if (!trimmed.startsWith("/")) {
        new URL(trimmed);
      }
      setLocalError("");
      onChange(trimmed);
    } catch {
      setLocalError("Please enter a valid URL");
    }
  };

  // ── Clear ───────────────────────────────────────────────────
  const clearImage = () => {
    setUrlInput("");
    setLocalError("");
    if (inputRef.current) inputRef.current.value = "";
    onClear?.();
    onChange("");
  };

  const hasPreview = !!value;

  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-text-primary mb-1.5">
          {label}
        </label>
      )}

      {/* ── Preview ──────────────────────────────────────── */}
      {hasPreview && (
        <div className={`relative rounded-xl overflow-hidden border border-border-light mb-3 ${previewHeight} bg-bg-light`}>
          <img
            src={previewUrl}
            alt="Preview"
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "";
              (e.target as HTMLImageElement).alt = "Failed to load image";
            }}
          />
          {isUploading && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
              <Loader2 className="animate-spin text-primary" size={24} />
            </div>
          )}
          <button
            type="button"
            onClick={clearImage}
            disabled={isUploading}
            className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors backdrop-blur-sm disabled:opacity-50"
            title="Remove image"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── Mode Tabs ────────────────────────────────────── */}
      <div className="flex gap-1 mb-3 bg-bg-light border border-border-light rounded-lg p-1">
        {([
          { key: "file" as const, icon: <Monitor size={13} />, label: "Upload File" },
          { key: "url" as const, icon: <Link2 size={13} />, label: "Paste URL" },
        ]).map(({ key, icon, label: tabLabel }) => (
          <button
            key={key}
            type="button"
            onClick={() => { setMode(key); setUrlError(""); }}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
              mode === key
                ? "bg-primary text-white shadow-sm"
                : "text-text-secondary hover:text-text-primary hover:bg-surface-light"
            }`}
          >
            {icon}
            {tabLabel}
          </button>
        ))}
      </div>

      {/* ── File Upload Zone ─────────────────────────────── */}
      {mode === "file" && (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
            dragActive
              ? "border-primary bg-primary/5 scale-[1.01]"
              : error
              ? "border-danger bg-danger/5"
              : "border-border-light hover:border-primary/50 hover:bg-primary/5"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleInputChange}
            className="hidden"
          />
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Upload size={18} className="text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">
                <span className="text-primary">Click to upload</span>{" "}
                or drag and drop
              </p>
              <p className="text-xs text-text-secondary mt-0.5">
                {hint || `Images up to ${maxSize}MB`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── URL Input ────────────────────────────────────── */}
      {mode === "url" && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Link2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => { setUrlInput(e.target.value); setUrlError(""); }}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyUrl(); } }}
                placeholder="https://example.com/image.jpg"
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border outline-none transition-colors ${
                  urlError
                    ? "border-danger focus:ring-2 focus:ring-danger/20"
                    : "border-border-light focus:border-primary focus:ring-2 focus:ring-primary/20"
                } bg-surface-light`}
              />
            </div>
            <button
              type="button"
              onClick={applyUrl}
              className="px-4 py-2.5 text-sm font-medium rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors whitespace-nowrap"
            >
              Apply
            </button>
          </div>
          {urlError && (
            <p className="text-xs text-danger flex items-center gap-1">
              <X size={12} /> {urlError}
            </p>
          )}
          <p className="text-xs text-text-secondary">
            Paste a direct link to an image (JPG, PNG, WebP)
          </p>
        </div>
      )}

      {error && <p className="text-xs text-danger mt-1.5">{error}</p>}
    </div>
  );
}
