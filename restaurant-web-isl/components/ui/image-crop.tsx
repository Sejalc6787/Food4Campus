"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Button } from "./button";
import { RotateCcw, ZoomIn, ZoomOut, Check } from "lucide-react";

interface ImageCropProps {
  src: string;
  aspectRatio?: number;
  onCrop: (croppedBlob: Blob) => void;
  onCancel: () => void;
}

export function ImageCrop({ src, aspectRatio = 1, onCrop, onCancel }: ImageCropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      draw();
    };
    img.src = src;
  }, [src]);

  useEffect(() => {
    draw();
  }, [scale, offset]);

  const draw = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 300;
    canvas.width = size;
    canvas.height = size / aspectRatio;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f3f4f6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const imgW = img.width * scale;
    const imgH = img.height * scale;
    const x = (canvas.width - imgW) / 2 + offset.x;
    const y = (canvas.height - imgH) / 2 + offset.y;

    ctx.drawImage(img, x, y, imgW, imgH);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => setDragging(false);

  const handleCrop = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (blob) onCrop(blob);
    }, "image/jpeg", 0.9);
  };

  return (
    <div className="space-y-4">
      <div
        className="relative mx-auto border-2 border-dashed border-border-light rounded-lg overflow-hidden cursor-move"
        style={{ width: 300, height: 300 / aspectRatio }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <canvas ref={canvasRef} className="w-full h-full" />
      </div>

      <div className="flex items-center justify-center gap-3">
        <button onClick={() => setScale((s) => Math.max(0.1, s - 0.1))} className="p-2 rounded-lg hover:bg-bg-light">
          <ZoomOut size={18} />
        </button>
        <input
          type="range"
          min="0.1"
          max="3"
          step="0.05"
          value={scale}
          onChange={(e) => setScale(parseFloat(e.target.value))}
          className="w-32"
        />
        <button onClick={() => setScale((s) => Math.min(3, s + 0.1))} className="p-2 rounded-lg hover:bg-bg-light">
          <ZoomIn size={18} />
        </button>
        <button onClick={() => { setScale(1); setOffset({ x: 0, y: 0 }); }} className="p-2 rounded-lg hover:bg-bg-light">
          <RotateCcw size={18} />
        </button>
      </div>

      <div className="flex gap-2 justify-end">
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button onClick={handleCrop} icon={<Check size={16} />}>Apply Crop</Button>
      </div>
    </div>
  );
}
