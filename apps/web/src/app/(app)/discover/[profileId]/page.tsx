import type { Metadata } from "next";
import { ProfileDetail } from "@/features/matching/components/profile-detail";

export const metadata: Metadata = { title: "Compatibility profile" };

export default async function ProfileDetailPage({
  params,
}: {
  params: Promise<{ profileId: string }>;
}) {
  const { profileId } = await params;
  return <ProfileDetail userId={profileId} />;
}
