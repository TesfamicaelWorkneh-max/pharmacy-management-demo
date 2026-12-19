import { getImageKit } from "../../config/imagekit.js";
import AppError from "../../utils/appError.js";

export const generateUploadAuthentication = () => {
  try {
    return getImageKit().helper.getAuthenticationParameters();
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(
      "Unable to generate image upload credentials",
      500
    );
  }
};