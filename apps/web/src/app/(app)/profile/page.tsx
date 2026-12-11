import type { Metadata } from "next";
import { MySkyProfile } from "@/features/matching/components/sky-profile";
import { ProfileEditor } from "@/features/profile/components/profile-editor";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <ProfileEditor />
      <MySkyProfile />
    </main>
  );
}
