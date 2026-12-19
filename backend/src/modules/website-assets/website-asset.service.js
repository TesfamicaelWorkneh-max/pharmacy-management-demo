
import { getImageKit } from "../../config/imagekit.js";
import AppError from "../../utils/appError.js";

import * as assetRepository from "./website-asset.repository.js";
import * as userRepository from "./website-asset.user.repository.js";

const WEBSITE_ASSET_KEYS = ["LOGO", "SIGN_IN_HERO"];

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const WEBSITE_FOLDER = "/pharmacy/website-assets";
const PROFILE_FOLDER = "/pharmacy/profile";

// --------------------------------------------------
// VALIDATE SUBMITTED IMAGE METADATA
// --------------------------------------------------

const validateImageMetadata = (file) => {
  if (!file || typeof file !== "object") {
    throw new AppError("Invalid image information", 400);
  }

  const { fileId, url, fileName, mimeType, fileSize } = file;

  if (
    !fileId ||
    typeof fileId !== "string" ||
    !url ||
    typeof url !== "string"
  ) {
    throw new AppError(
      "Invalid uploaded image information",
      400
    );
  }

  if (
    !ALLOWED_MIME_TYPES.includes(mimeType) ||
    !Number.isInteger(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_FILE_SIZE
  ) {
    throw new AppError(
      "Only JPEG, PNG, and WebP images up to 5 MB are allowed",
      400
    );
  }

  if (
    typeof fileName !== "string" ||
    fileName.trim().length === 0
  ) {
    throw new AppError("Image filename is required", 400);
  }

  return {
    fileId,
    url,
    fileName,
    mimeType,
    fileSize,
  };
};

// --------------------------------------------------
// VERIFY IMAGEKIT FILE
// --------------------------------------------------

const verifyImageKitFile = async (file, expectedFolder) => {
  const imagekit = getImageKit();

  let uploadedFile;

  try {
    uploadedFile = await imagekit.files.get(file.fileId);
  } catch (error) {
    console.error(
      "[ImageKit] File verification lookup failed:",
      error.message
    );

    throw new AppError(
      "Uploaded image could not be verified",
      400
    );
  }

  const actualPath = uploadedFile.filePath;
  const actualMimeType = uploadedFile.mime;
  const actualSize = uploadedFile.size;

  const checks = {
    validPath:
      typeof actualPath === "string" &&
      actualPath.startsWith(`${expectedFolder}/`),

    urlMatches:
  typeof file.url === "string" &&
  typeof uploadedFile.url === "string" &&
  new URL(file.url).origin === new URL(uploadedFile.url).origin &&
  new URL(file.url).pathname === new URL(uploadedFile.url).pathname,

    fileNameMatches:
      uploadedFile.name === file.fileName,

    mimeTypeMatches:
      actualMimeType === file.mimeType,

    sizeMatches:
      actualSize === file.fileSize,

    allowedMimeType:
      ALLOWED_MIME_TYPES.includes(actualMimeType),

    sizeWithinLimit:
      Number.isInteger(actualSize) &&
      actualSize > 0 &&
      actualSize <= MAX_FILE_SIZE,
  };

  if (Object.values(checks).some((passed) => !passed)) {
    console.error(
      "[ImageKit] Verification mismatch:",
      {
        checks,

        submitted: {
          fileName: file.fileName,
          mimeType: file.mimeType,
          fileSize: file.fileSize,
        },

        actual: {
          filePath: actualPath,
          fileName: uploadedFile.name,
          mimeType: actualMimeType,
          fileSize: actualSize,
          url: uploadedFile.url,
        },

        expectedFolder,
      }
    );

    throw new AppError(
      "The uploaded image does not meet the required conditions",
      400
    );
  }

  return {
    url: uploadedFile.url,
    fileId: uploadedFile.fileId,
    fileName: uploadedFile.name,
    mimeType: uploadedFile.mime,
    fileSize: uploadedFile.size,
  };
};

// --------------------------------------------------
// DELETE IMAGEKIT FILE
// --------------------------------------------------

const deleteImageKitFile = async (fileId) => {
  if (!fileId) return;

  try {
    await getImageKit().files.delete(fileId);
  } catch (error) {
    console.error(
      "[ImageKit] Failed to delete old image:",
      fileId,
      error.message
    );
  }
};

// --------------------------------------------------
// WEBSITE ASSETS
// --------------------------------------------------

export const getWebsiteAssets = async () => {
  return assetRepository.findAll();
};

export const updateWebsiteAsset = async (
  key,
  uploadedImage
) => {
  if (!WEBSITE_ASSET_KEYS.includes(key)) {
    throw new AppError("Invalid website image type", 400);
  }

  const submittedFile = validateImageMetadata(uploadedImage);

  const verifiedFile = await verifyImageKitFile(
    submittedFile,
    WEBSITE_FOLDER
  );

  const existingAsset = await assetRepository.findByKey(key);

  if (existingAsset?.fileId === verifiedFile.fileId) {
    return existingAsset;
  }

  let savedAsset;

  try {
    if (existingAsset) {
      savedAsset = await assetRepository.update(
        existingAsset.id,
        verifiedFile
      );
    } else {
      savedAsset = await assetRepository.create({
        key,
        ...verifiedFile,
      });
    }
  } catch (error) {
    // Do not delete a file that is already referenced.
    throw error;
  }

  if (existingAsset?.fileId) {
    await deleteImageKitFile(existingAsset.fileId);
  }

  return savedAsset;
};

// --------------------------------------------------
// MANAGER PROFILE IMAGE
// --------------------------------------------------

export const getManagerProfileImage = async (managerId) => {
  const manager = await userRepository.findUserById(managerId);

  if (!manager || manager.role !== "MANAGER") {
    throw new AppError("Manager account not found", 404);
  }

  return manager;
};

export const updateManagerProfileImage = async (
  managerId,
  uploadedImage
) => {
  const manager = await userRepository.findUserById(managerId);

  if (!manager || manager.role !== "MANAGER") {
    throw new AppError("Manager account not found", 404);
  }

  const submittedFile = validateImageMetadata(uploadedImage);

  const verifiedFile = await verifyImageKitFile(
    submittedFile,
    PROFILE_FOLDER
  );

  if (manager.profileImageFileId === verifiedFile.fileId) {
    return manager;
  }

  const updatedManager = await userRepository.updateProfileImage(
    managerId,
    {
      profileImageUrl: verifiedFile.url,
      profileImageFileId: verifiedFile.fileId,
    }
  );

  if (manager.profileImageFileId) {
    await deleteImageKitFile(manager.profileImageFileId);
  }

  return updatedManager;
};

export const removeManagerProfileImage = async (managerId) => {
  const manager = await userRepository.findUserById(managerId);

  if (!manager || manager.role !== "MANAGER") {
    throw new AppError("Manager account not found", 404);
  }

  if (!manager.profileImageFileId) {
    return manager;
  }

  const updatedManager = await userRepository.updateProfileImage(
    managerId,
    {
      profileImageUrl: null,
      profileImageFileId: null,
    }
  );

  await deleteImageKitFile(manager.profileImageFileId);

  return updatedManager;
};
