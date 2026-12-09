"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useKitchenStore } from "@/lib/kitchen-store";
import { useToast } from "@/components/toast-provider";

export function ImageUploadField({
  label,
  value,
  onChange,
  category,
  placeholder = "https://res.cloudinary.com/...",
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  category: "dishes" | "menus";
  placeholder?: string;
}) {
  const { uploadImage } = useKitchenStore();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    const res = await uploadImage(file, category);
    setUploading(false);
    if (!res.ok || !res.url) {
      toast.error(
        res.error ?? "Could not upload image.",
        "Cloudinary Upload Failed"
      );
      return;
    }
    onChange(res.url);
    toast.success("Image uploaded to Cloudinary.", "Photo Ready");
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-[#9CB092]">
          {label}
        </label>
        <span className="text-[10px] font-medium text-[#90A955]">
          Cloudinary or Image URL
        </span>
      </div>

      <div className="flex items-center gap-3">
        {value ? (
          <div className="relative w-16 h-16 rounded-2xl overflow-hidden border border-[#90A955]/35 bg-[#0D1B0E] shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Preview"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => onChange("")}
              title="Remove image"
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-[#E87A64] flex items-center justify-center hover:bg-black cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-16 h-16 rounded-2xl border border-dashed border-[#90A955]/40 bg-[#0D1B0E] hover:bg-[#192F1A] text-[#90A955] flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <ImagePlus className="w-5 h-5" />
                <span className="text-[9px] font-bold">Upload</span>
              </>
            )}
          </button>
        )}

        <div className="flex-1 space-y-1.5 min-w-0">
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full h-10 rounded-2xl bg-[#0D1B0E] border border-[#90A955]/25 px-3 text-xs text-white placeholder:text-[#5F7358] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="text-[11px] font-bold text-[#E9F4A3] hover:text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Uploading to Cloudinary...</span>
                </>
              ) : (
                <>
                  <ImagePlus className="w-3 h-3" />
                  <span>{value ? "Replace photo" : "Choose image file (max 5 MB)"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
