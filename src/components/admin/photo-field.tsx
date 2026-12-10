"use client";

import { ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { VehiclePhoto } from "@/components/vehicles/vehicle-photo";
import { cn } from "@/lib/utils";

type Preview = {
  name: string;
  url: string;
};

function rememberFiles(input: HTMLInputElement, files: File[]) {
  if (files.length === 0) {
    return;
  }

  const current = input.files ? [...input.files] : [];

  if (
    current.length === files.length &&
    current.every((file, index) => file.name === files[index]?.name && file.size === files[index]?.size)
  ) {
    return;
  }

  const transfer = new DataTransfer();

  for (const file of files) {
    transfer.items.add(file);
  }

  input.files = transfer.files;
}

export function PhotoField({ coverMode }: { coverMode: "required" | "optional" }) {
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [cover, setCover] = useState(0);
  const [replaceCover, setReplaceCover] = useState(coverMode === "required");
  const previewsRef = useRef<Preview[]>([]);
  const filesRef = useRef<File[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    previewsRef.current = previews;
  }, [previews]);

  useEffect(() => {
    const input = inputRef.current;

    if (input) {
      rememberFiles(input, filesRef.current);
    }
  }, [previews]);

  useEffect(() => {
    const input = inputRef.current;
    const form = input?.form;

    if (!form) {
      return;
    }

    function keepSelectedFiles() {
      const field = inputRef.current;

      if (field) {
        rememberFiles(field, filesRef.current);
      }
    }

    form.addEventListener("submit", keepSelectedFiles, true);

    return () => form.removeEventListener("submit", keepSelectedFiles, true);
  }, []);

  useEffect(() => {
    return () => {
      for (const preview of previewsRef.current) {
        URL.revokeObjectURL(preview.url);
      }
    };
  }, []);

  function onFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    filesRef.current = files;

    for (const preview of previewsRef.current) {
      URL.revokeObjectURL(preview.url);
    }

    setPreviews(files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })));
    setCover(0);
  }

  const showCover = previews.length > 0 && (coverMode === "required" || replaceCover);

  const selectedLabel =
    previews.length === 0
      ? "Choisir des photos"
      : previews.length > 1
        ? `${previews.length} photos sélectionnées`
        : "1 photo sélectionnée";

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <p className="text-sm font-medium text-foreground">Photos</p>
        <label
          htmlFor="photos"
          className="group grid cursor-pointer justify-items-center gap-3 rounded-3xl border border-dashed border-sky-300 bg-sky-50 px-6 py-8 text-center transition hover:border-sky-500 hover:bg-sky-100"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-white text-sky-700 shadow-[0_1px_2px_rgba(14,116,144,0.12)]">
            <ImagePlus className="size-5" />
          </span>
          <span className="grid gap-1">
            <span className="text-sm font-semibold text-sky-950">{selectedLabel}</span>
            <span className="text-xs text-sky-900/70">JPEG, PNG ou WebP. 6 photos maximum, 10 Mo chacune, 30 Mo au total.</span>
          </span>
        </label>
        <input
          ref={inputRef}
          id="photos"
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          multiple
          onChange={onFiles}
          className="sr-only"
        />
      </div>
      {coverMode === "optional" && previews.length > 0 ? (
        <label className="flex items-center gap-2 text-sm text-primary">
          <input
            type="checkbox"
            checked={replaceCover}
            onChange={(event) => setReplaceCover(event.target.checked)}
          />
          Utiliser une de ces photos comme couverture
        </label>
      ) : null}
      {showCover ? (
        <ul className="grid gap-3 sm:grid-cols-3">
          {previews.map((preview, index) => (
            <li
              key={preview.url}
              className={cn(
                "grid gap-2 rounded-2xl border p-2",
                cover === index ? "border-sky-400 bg-sky-50" : "border-border bg-card",
              )}
            >
              <VehiclePhoto src={preview.url} alt={preview.name} className="h-28 w-full rounded-xl object-cover" />
              <label className="flex items-center gap-2 text-sm text-primary">
                <input
                  type="radio"
                  name="coverIndex"
                  value={index}
                  checked={cover === index}
                  onChange={() => setCover(index)}
                />
                Couverture
              </label>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
