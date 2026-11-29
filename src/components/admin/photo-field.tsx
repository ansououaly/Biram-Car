"use client";

import { useEffect, useRef, useState } from "react";

import { fieldClass, labelClass } from "@/components/admin/controls";
import { VehiclePhoto } from "@/components/vehicles/vehicle-photo";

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

  return (
    <div className="grid gap-3">
      <div className={fieldClass}>
        <label className={labelClass} htmlFor="photos">
          Photos
        </label>
        <input
          ref={inputRef}
          id="photos"
          name="photos"
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          multiple
          onChange={onFiles}
          className="text-sm"
        />
        <p className="text-xs text-muted-foreground">
          JPEG, PNG ou WebP. 6 photos maximum, 10 Mo chacune, 30 Mo au total.
        </p>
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
            <li key={preview.url} className="grid gap-2">
              <VehiclePhoto src={preview.url} alt={preview.name} className="h-28 w-full rounded-lg object-cover" />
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
