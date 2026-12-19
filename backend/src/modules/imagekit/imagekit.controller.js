import * as imagekitService from "./imagekit.service.js";
import {
  getImageKitPublicConfig,
} from "../../config/imagekit.js";

export const getUploadAuthentication = (req, res) => {
  const authentication =
    imagekitService.generateUploadAuthentication();

  res.status(200).json({
    status: "success",
    data: {
      ...authentication,
      ...getImageKitPublicConfig(),
    },
  });
};