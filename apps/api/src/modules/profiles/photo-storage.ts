import { join } from 'node:path';

// Mount a persistent Railway volume here; local development keeps its existing path.
export const getProfilePhotosDirectory = () =>
  process.env.PROFILE_PHOTOS_DIR ??
  join(process.cwd(), 'storage', 'profile-photos');
