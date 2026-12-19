
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import { useAuthStore } from "@/stores/auth.store";

import {
  getPublicWebsiteAssets,
  getWebsiteAssets,
  uploadWebsiteAsset,
  getManagerProfileImage,
  uploadManagerProfileImage,
  removeManagerProfileImage,
} from "../api/website-assets.api";

const websiteAssetKeys = {
  all: ["website-assets"],
  public: ["website-assets", "public"],
  manager: ["website-assets", "manager"],
  profile: ["manager-profile-image"],
};

// --------------------------------------------------
// PUBLIC WEBSITE ASSETS
// --------------------------------------------------

export const usePublicWebsiteAssets = () => {
  return useQuery({
    queryKey: websiteAssetKeys.public,
    queryFn: getPublicWebsiteAssets,
    staleTime: 5 * 60 * 1000,
  });
};

// --------------------------------------------------
// MANAGER WEBSITE ASSETS
// --------------------------------------------------

export const useWebsiteAssets = () => {
  return useQuery({
    queryKey: websiteAssetKeys.manager,
    queryFn: getWebsiteAssets,
  });
};

export const useUploadWebsiteAsset = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ key, file }) =>
      uploadWebsiteAsset(key, file),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: websiteAssetKeys.all,
      });

      toast.success("Website image updated successfully.");
    },

    onError: (error) => {
      toast.error(error.message || "Image upload failed.");
    },
  });
};

// --------------------------------------------------
// MANAGER PROFILE IMAGE
// --------------------------------------------------

export const useManagerProfileImage = () => {
  return useQuery({
    queryKey: websiteAssetKeys.profile,
    queryFn: getManagerProfileImage,
  });
};

export const useUploadManagerProfileImage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadManagerProfileImage,

    onSuccess: (result) => {
      const manager = result?.data?.manager;

      if (manager?.profileImageUrl) {
        useAuthStore.getState().updateUser({
          profileImageUrl: manager.profileImageUrl,
          profileImageFileId: manager.profileImageFileId,
        });
      }

      queryClient.invalidateQueries({
        queryKey: websiteAssetKeys.profile,
      });

      toast.success("Profile photo updated successfully.");
    },

    onError: (error) => {
      toast.error(error.message || "Profile photo upload failed.");
    },
  });
};

// --------------------------------------------------
// REMOVE MANAGER PROFILE IMAGE
// --------------------------------------------------

export const useRemoveManagerProfileImage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeManagerProfileImage,

    onSuccess: () => {
      useAuthStore.getState().updateUser({
        profileImageUrl: null,
        profileImageFileId: null,
      });

      queryClient.setQueryData(
        websiteAssetKeys.profile,
        (previous) => ({
          ...previous,
          data: {
            ...previous?.data,
            profileImageUrl: null,
            profileImageFileId: null,
          },
        })
      );

      toast.success("Profile photo removed.");
    },

    onError: (error) => {
      toast.error(error.message || "Unable to remove profile photo.");
    },
  });
};
