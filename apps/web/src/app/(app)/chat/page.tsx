import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatExperience } from "@/features/chat/components/chat-experience";

export const metadata: Metadata = { title: "Messages" };

export default function ChatPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 lg:px-8 lg:py-8">
      <Suspense fallback={<ChatLoadingFallback />}>
        <ChatExperience />
      </Suspense>
    </main>
  );
}

function ChatLoadingFallback() {
  return (
    <div className="surface grid min-h-[calc(100dvh-7rem-env(safe-area-inset-bottom))] md:min-h-[calc(100dvh-3rem)] lg:min-h-[calc(100dvh-4rem)] place-items-center rounded-2xl">
      <p className="text-sm text-muted-foreground">Loading conversations…</p>
    </div>
  );
}
