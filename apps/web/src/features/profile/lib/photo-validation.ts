export const acceptedPhotoTypes = ["image/jpeg", "image/png", "image/webp"];
export const maxPhotoSize = 5 * 1024 * 1024;

export function validateProfilePhoto(
  files: readonly Pick<File, "type" | "size">[],
) {
  if (files.length !== 1) return "Choose one photo at a time";
  const file = files[0]!;
  if (!acceptedPhotoTypes.includes(file.type)) {
    return "Choose a JPG, PNG, or WebP image";
  }
  if (file.size === 0) return "This file is empty — choose another photo";
  if (file.size > maxPhotoSize) return "Choose a photo no larger than 5 MB";
  return null;
}
