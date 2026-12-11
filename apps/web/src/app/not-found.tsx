import Link from "next/link";
import { TranslatedText } from "@/shared/i18n/locale";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-6 py-16">
      <p className="text-sm text-muted-foreground">404</p>
      <h1 className="font-heading mt-3 text-3xl">
        <TranslatedText text="Page not found" />
      </h1>
      <p className="mt-4 text-sm text-muted-foreground">
        <TranslatedText text="This page may have moved or no longer exists." />
      </p>
      <Link
        href="/discover"
        className="mt-6 inline-flex min-h-11 items-center text-sm text-primary"
      >
        <TranslatedText text="Back to discover" />
      </Link>
    </main>
  );
}
