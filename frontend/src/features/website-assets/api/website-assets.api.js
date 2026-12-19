
import { apiRequest } from "@/services/api";

// --------------------------------------------------
// PUBLIC WEBSITE ASSETS
// --------------------------------------------------

export const getPublicWebsiteAssets = async () => {
  return apiRequest("/api/public/website-assets", {
    token: null,
  });
};

// --------------------------------------------------
// MANAGER WEBSITE ASSETS
// --------------------------------------------------

export const getWebsiteAssets = async () => {
  return apiRequest("/api/website-assets");
};

export const updateWebsiteAsset = async (key, image) => {
  return apiRequest(`/api/website-assets/${key}`, {
    method: "PUT",
    body: image,
  });
};

// --------------------------------------------------
// MANAGER PROFILE IMAGE
// --------------------------------------------------

export const getManagerProfileImage = async () => {
  return apiRequest("/api/manager/profile-image");
};

export const updateManagerProfileImage = async (image) => {
  return apiRequest("/api/manager/profile-image", {
    method: "PUT",
    body: image,
  });
};

export const removeManagerProfileImage = async () => {
  return apiRequest("/api/manager/profile-image", {
    method: "DELETE",
  });
};

// --------------------------------------------------
// IMAGEKIT DIRECT UPLOAD
// --------------------------------------------------

export const uploadImageToImageKit = async (
  file,
  folder
) => {
  if (!file) {
    throw new Error("Please select an image.");
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  const maxSize = 5 * 1024 * 1024;

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Only JPEG, PNG, and WebP images are allowed.");
  }

  if (file.size > maxSize) {
    throw new Error("Image size must not exceed 5 MB.");
  }

  // Get temporary upload credentials from our backend.
  const authResponse = await apiRequest("/api/imagekit/auth");

  const {
    token,
    expire,
    signature,
    publicKey,
  } = authResponse.data;

  const formData = new FormData();

  formData.append("file", file);
  formData.append("fileName", file.name);
  formData.append("folder", folder);
  formData.append("publicKey", publicKey);
  formData.append("token", token);
  formData.append("expire", String(expire));
  formData.append("signature", signature);

  let response;

  try {
   response = await fetch(
  "https://upload.imagekit.io/api/v1/files/upload",
  {
    method: "POST",
    body: formData,
  }
);
  } catch {
    throw new Error("Unable to connect to ImageKit.");
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message || "Image upload failed."
    );
  }

  return {
    fileId: result.fileId,
    url: result.url,
    fileName: result.name,
    mimeType: file.type,
    fileSize: file.size,
  };
};

// --------------------------------------------------
// COMPLETE UPLOAD WORKFLOW
// --------------------------------------------------

export const uploadWebsiteAsset = async (key, file) => {
  const uploadedImage = await uploadImageToImageKit(
    file,
    "/pharmacy/website-assets"
  );

  return updateWebsiteAsset(key, uploadedImage);
};

export const uploadManagerProfileImage = async (file) => {
  const uploadedImage = await uploadImageToImageKit(
    file,
    "/pharmacy/profile"
  );

  return updateManagerProfileImage(uploadedImage);
};
