"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Upload, X, File as FileIcon, Image as ImageIcon } from "lucide-react";

interface FileUploadProps {
  label?: string;
  accept?: string;
  multiple?: boolean;
  maxSize?: number; // in MB
  onChange: (files: File[]) => void;
  value?: File[];
  error?: string;
  hint?: string;
  className?: string;
}

export function FileUpload({
  label,
  accept = "image/*",
  multiple = false,
  maxSize = 5,
  onChange,
  value = [],
  error,
  hint,
  className = "",
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const files = Array.from(fileList).filter((f) => f.size <= maxSize * 1024 * 1024);
    if (multiple) {
      onChange([...value, ...files]);
    } else {
      onChange(files.slice(0, 1));
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const removeFile = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const isImage = accept.includes("image");

  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-text-primary mb-1">{label}</label>}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          dragActive
            ? "border-primary bg-primary/5"
            : error
            ? "border-danger bg-danger/5"
            : "border-border-light hover:border-primary/50 hover:bg-primary/5"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e: ChangeEvent<HTMLInputElement>) => handleFiles(e.target.files)}
          className="hidden"
        />
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Upload size={20} className="text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium">
              <span className="text-primary">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-text-secondary mt-1">
              {hint || `${accept.replace("/*", "").toUpperCase()} files up to ${maxSize}MB`}
            </p>
          </div>
        </div>
      </div>

      {/* File previews */}
      {value.length > 0 && (
        <div className="mt-3 space-y-2">
          {value.map((file, i) => (
            <div key={i} className="flex items-center gap-3 p-2 rounded-lg bg-bg-light border border-border-light">
              <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center shrink-0">
                {isImage ? <ImageIcon size={16} className="text-primary" /> : <FileIcon size={16} className="text-primary" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.name}</p>
                <p className="text-xs text-text-secondary">{(file.size / 1024).toFixed(0)} KB</p>
              </div>
              <button onClick={(e) => { e.stopPropagation(); removeFile(i); }} className="text-text-secondary hover:text-danger p-1">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-danger mt-1">{error}</p>}
    </div>
  );
}
