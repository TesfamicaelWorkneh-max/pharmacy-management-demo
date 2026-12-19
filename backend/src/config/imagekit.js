import ImageKit from "@imagekit/nodejs";

let imagekitInstance;

export const getImageKit = () => {
  if (imagekitInstance) return imagekitInstance;

  const {
    IMAGEKIT_PUBLIC_KEY,
    IMAGEKIT_PRIVATE_KEY,
    IMAGEKIT_URL_ENDPOINT,
  } = process.env;

  if (
    !IMAGEKIT_PUBLIC_KEY ||
    !IMAGEKIT_PRIVATE_KEY ||
    !IMAGEKIT_URL_ENDPOINT
  ) {
    throw new Error(
      "ImageKit environment variables are not configured"
    );
  }

  imagekitInstance = new ImageKit({
    privateKey: IMAGEKIT_PRIVATE_KEY,
  });

  return imagekitInstance;
};

export const getImageKitPublicConfig = () => ({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
});