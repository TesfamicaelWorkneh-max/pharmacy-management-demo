
"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  ImagePlus,
  Trash2,
  LoaderCircle,
  UserRound,
  Camera,
} from "lucide-react";
import { toast } from "sonner";

import {
  useWebsiteAssets,
  useUploadWebsiteAsset,
  useManagerProfileImage,
  useUploadManagerProfileImage,
  useRemoveManagerProfileImage,
} from "@/features/website-assets/hooks/useWebsiteAssets";

function ImageUploadCard({
  title,
  description,
  imageUrl,
  onUpload,
  isPending,
  inputRef,
}) {
  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];

    // Allow selecting the same file again later.
    event.target.value = "";

    if (!file) return;

    try {
      await onUpload(file);
    } catch (error) {
      toast.error(error.message || "Image upload failed.");
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#192720]">
      <div className="mb-4">
        <h3 className="font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>

        <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
          {description}
        </p>
      </div>

      <div className="mb-4 flex min-h-36 items-center justify-center overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 dark:border-gray-600 dark:bg-gray-900">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={title}
            width={480}
            height={240}
            unoptimized
            className="max-h-36 w-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-gray-400">
            <ImagePlus size={30} />
            <span className="text-xs">No image uploaded</span>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      <button
        type="button"
        disabled={isPending}
        onClick={() => inputRef.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#176b48] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#104b35] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <LoaderCircle size={17} className="animate-spin" />
        ) : (
          <ImagePlus size={17} />
        )}

        {isPending ? "Uploading..." : imageUrl ? "Change image" : "Upload image"}
      </button>

      <p className="mt-2 text-center text-xs text-gray-400">
        JPEG, PNG, or WebP · Maximum 5 MB
      </p>
    </div>
  );
}

export default function WebsiteImageSettings() {
  const logoInputRef = useRef(null);
  const heroInputRef = useRef(null);

  const { data: assetsResponse, isLoading } = useWebsiteAssets();
  const uploadAsset = useUploadWebsiteAsset();

  const assets = assetsResponse?.data?.assets || [];

  const logoUrl = assets.find((asset) => asset.key === "LOGO")?.url || null;
  const heroUrl =
    assets.find((asset) => asset.key === "SIGN_IN_HERO")?.url || null;

  const handleUpload = async (key, file) => {
    await uploadAsset.mutateAsync({ key, file });
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500 dark:border-gray-700 dark:bg-[#192720] dark:text-gray-400">
        Loading pharmacy images...
      </div>
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
          Pharmacy Branding
        </h3>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Manage the logo and background image displayed on the sign-in page
          and throughout the pharmacy system.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ImageUploadCard
          title="Pharmacy Logo"
          description="The logo displayed in the pharmacy dashboard and sign-in page."
          imageUrl={logoUrl}
          inputRef={logoInputRef}
          isPending={uploadAsset.isPending}
          onUpload={(file) => handleUpload("LOGO", file)}
        />

        <ImageUploadCard
          title="Sign-in Hero Image"
          description="The pharmacy interior image displayed on the sign-in page."
          imageUrl={heroUrl}
          inputRef={heroInputRef}
          isPending={uploadAsset.isPending}
          onUpload={(file) => handleUpload("SIGN_IN_HERO", file)}
        />
      </div>
    </section>
  );
}

export function ManagerProfileImageSettings({ user }) {
  const inputRef = useRef(null);

  const { data: profileResponse } = useManagerProfileImage();
  const uploadProfileImage = useUploadManagerProfileImage();
  const removeProfileImage = useRemoveManagerProfileImage();

  const profileImageUrl =
    profileResponse?.data?.profileImageUrl ||
    profileResponse?.data?.profileImage?.url ||
    user?.profileImageUrl ||
    null;

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    try {
      await uploadProfileImage.mutateAsync(file);
    } catch (error) {
      toast.error(error.message || "Could not upload profile photo.");
    }
  };

  const handleRemove = async () => {
    try {
      await removeProfileImage.mutateAsync();
    } catch (error) {
      toast.error(error.message || "Could not remove profile photo.");
    }
  };

  const isPending =
    uploadProfileImage.isPending || removeProfileImage.isPending;

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-[#192720]">
      <div className="mb-5">
        <h3 className="font-semibold text-gray-900 dark:text-white">
          Manager Profile Photo
        </h3>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Upload a photo to display in your dashboard account menu.
        </p>
      </div>

      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-green-50 text-green-800 dark:border-gray-700 dark:bg-green-900/30 dark:text-green-300">
          {profileImageUrl ? (
            <Image
              src={profileImageUrl}
              alt="Manager profile"
              width={96}
              height={96}
              unoptimized
              className="h-full w-full object-cover"
            />
          ) : (
            <UserRound size={38} />
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleUpload}
          />

          <button
            type="button"
            disabled={isPending}
            onClick={() => inputRef.current?.click()}
            className="flex items-center gap-2 rounded-xl bg-[#176b48] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#104b35] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploadProfileImage.isPending ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Camera size={17} />
            )}

            {profileImageUrl ? "Change photo" : "Upload photo"}
          </button>

          {profileImageUrl && (
            <button
              type="button"
              disabled={isPending}
              onClick={handleRemove}
              className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30"
            >
              {removeProfileImage.isPending ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Trash2 size={17} />
              )}

              Remove photo
            </button>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-400">
        JPEG, PNG, or WebP · Maximum 5 MB
      </p>
    </section>
  );
}
