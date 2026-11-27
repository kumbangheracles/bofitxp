"use client";

import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/libs/utils";

export type UploadImageProps = {
  value?: File | null;
  onChange?: (file: File | null) => void;
  initialPreviewUrl?: string | null;
  label?: string;
  helperText?: string;
  accept?: string;
  className?: string;
  id?: string;
};

export function UploadImage({
  value,
  onChange,
  initialPreviewUrl,
  label = "Image",
  helperText = "PNG, JPG, WebP up to 2 MB",
  accept = "image/jpeg,image/png,image/webp",
  className,
  id,
}: UploadImageProps) {
  const inputId = id ?? "upload-image";
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [internalFile, setInternalFile] = useState<File | null>(value ?? null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    initialPreviewUrl ?? null,
  );
  const [isDragging, setIsDragging] = useState(false);

  const currentFile = value ?? internalFile;

  useEffect(() => {
    setInternalFile(value ?? null);
  }, [value]);

  useEffect(() => {
    if (!currentFile) {
      setPreviewUrl(initialPreviewUrl ?? null);
      return;
    }

    if (!currentFile.type.startsWith("image/")) {
      setPreviewUrl(initialPreviewUrl ?? null);
      return;
    }

    const objectUrl = URL.createObjectURL(currentFile);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [currentFile, initialPreviewUrl]);

  const updateFile = (file: File | null) => {
    if (value === undefined) {
      setInternalFile(file);
    }
    onChange?.(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null;
    updateFile(selectedFile);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFile = event.dataTransfer.files?.[0] ?? null;
    if (droppedFile && droppedFile.type.startsWith("image/")) {
      updateFile(droppedFile);
    }
  };

  const handleRemove = () => {
    updateFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-foreground"
        >
          {label}
        </label>
        {previewUrl && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            className="h-8 px-2 text-xs"
          >
            <X className="h-3.5 w-3.5" />
            Remove
          </Button>
        )}
      </div>

      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-input bg-card px-4 py-6 text-center transition-colors",
          isDragging && "border-primary bg-accent/40",
          !previewUrl && "hover:border-primary/70 hover:bg-accent/20",
        )}
      >
        {previewUrl ? (
          <div className="relative w-full">
            <img
              src={previewUrl}
              alt={label}
              className="h-48 w-full rounded-lg object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-gradient-to-t from-black/50 to-transparent py-3 text-xs text-white">
              Drag and drop a new image
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-muted-foreground">
            <div className="rounded-full bg-accent p-3">
              <UploadCloud className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium text-foreground">Drop image here</p>
              <p className="text-xs">or click to browse</p>
            </div>
          </div>
        )}
      </label>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleInputChange}
      />

      <p className="text-xs text-muted-foreground">{helperText}</p>
    </div>
  );
}
