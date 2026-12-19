import * as websiteAssetService from "./website-asset.service.js";

export const getPublicWebsiteAssets = async (req, res) => {
  const assets = await websiteAssetService.getWebsiteAssets();

  const publicAssets = assets.map((asset) => ({
    key: asset.key,
    url: asset.url,
  }));

  res.status(200).json({
    status: "success",
    data: {
      assets: publicAssets,
    },
  });
};