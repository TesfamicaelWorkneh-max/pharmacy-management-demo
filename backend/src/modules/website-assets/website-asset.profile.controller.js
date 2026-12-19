import * as websiteAssetService from "./website-asset.service.js";

export const getMyProfileImage = async (req, res) => {
  const manager = await websiteAssetService.getManagerProfileImage(
    req.user.id
  );

  res.status(200).json({
    status: "success",
    data: {
      profileImageUrl: manager.profileImageUrl,
      profileImageFileId: manager.profileImageFileId,
    },
  });
};

export const updateMyProfileImage = async (req, res) => {
  const manager = await websiteAssetService.updateManagerProfileImage(
    req.user.id,
    req.body
  );

  res.status(200).json({
    status: "success",
    message: "Profile image updated successfully",
    data: {
      manager,
    },
  });
};

export const removeMyProfileImage = async (req, res) => {
  const manager = await websiteAssetService.removeManagerProfileImage(
    req.user.id
  );

  res.status(200).json({
    status: "success",
    message: "Profile image removed successfully",
    data: {
      manager,
    },
  });
};