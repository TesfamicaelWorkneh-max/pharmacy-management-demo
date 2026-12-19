import * as websiteAssetService from "./website-asset.service.js";

export const getWebsiteAssets = async (req, res) => {
  const assets = await websiteAssetService.getWebsiteAssets();

  res.status(200).json({
    status: "success",
    results: assets.length,
    data: { assets },
  });
};

export const updateWebsiteAsset = async (req, res) => {
  const { key } = req.params;

  const asset = await websiteAssetService.updateWebsiteAsset(
    key,
    req.body
  );

  res.status(200).json({
    status: "success",
    message: "Website image updated successfully",
    data: { asset },
  });
};