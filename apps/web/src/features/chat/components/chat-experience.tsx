"use client";
import { useLocale } from "@/shared/i18n/locale";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  LoaderCircle,
  MessageCircle,
  Search,
  Send,
  Sun,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

import { getSessionUserId } from "@/features/auth/api";
import {
  getConversations,
  getMessages,
  messageSchema,
  sendMessage,
  type Message,
} from "@/features/chat/api";
import { getAccessToken } from "@/shared/api/client";
import { env } from "@/shared/config/env";
import { clearSentDraft } from "../lib/drafts";
import { cn } from "@/shared/lib/utils";

export function ChatExperience() {
  const { t } = useLocale();

  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const conversations = useQuery({
    queryKey: ["chat", "conversations"],
    queryFn: getConversations,
  });
  const requestedUser = searchParams.get("with");
  const [selectedId, setSelectedId] = useState<string | null>(requestedUser);
  const [mobileOpen, setMobileOpen] = useState(Boolean(requestedUser));
  useEffect(() => {
    setSelectedId(requestedUser);
    setMobileOpen(Boolean(requestedUser));
  }, [requestedUser]);
  const selectedConversation = conversations.data?.find(
    (item) => item.profile.userId === selectedId,
  );
  const activeId =
    selectedConversation?.profile.userId ??
    conversations.data?.[0]?.profile.userId ??
    null;
  const active = conversations.data?.find(
    (item) => item.profile.userId === activeId,
  );
  const messages = useQuery({
    queryKey: ["chat", "messages", activeId],
    queryFn: () => getMessages(activeId!),
    enabled: Boolean(activeId),
  });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draft = activeId ? (drafts[activeId] ?? "") : "";
  const setDraft = (value: string) => {
    if (activeId) setDrafts((previous) => ({ ...previous, [activeId]: value }));
  };
  const messageList = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const previousThread = useRef<string | null>(null);
  const [search, setSearch] = useState("");
  const mutation = useMutation({
    mutationFn: ({
      recipientId,
      text,
    }: {
      recipientId: string;
      text: string;
    }) => sendMessage(recipientId, text),
    onSuccess: (message, input) => {
      setDrafts((previous) =>
        clearSentDraft(previous, input.recipientId, input.text),
      );
      queryClient.setQueryData<Message[]>(
        ["chat", "messages", message.recipientId],
        (current) => appendUnique(current, message),
      );
      void queryClient.invalidateQueries({
        queryKey: ["chat", "conversations"],
      });
    },
  });

  useEffect(() => {
    const list = messageList.current;
    if (
      list &&
      (stickToBottom.current || previousThread.current !== activeId)
    ) {
      list.scrollTop = list.scrollHeight;
      stickToBottom.current = true;
    }
    previousThread.current = activeId;
  }, [activeId, messages.data, mobileOpen]);

  useEffect(() => {
    if (!conversations.isSuccess) return;
    if (!getAccessToken()) return;
    let active = true;
    const socket = io(env.chatUrl, {
      auth: (callback) => callback({ token: getAccessToken() }),
      transports: ["websocket"],
    });
    const onMessage = (payload: unknown) => {
      const parsed = messageSchema.safeParse(payload);
      if (!parsed.success) return;
      const message = parsed.data;
      const me = getSessionUserId();
      const otherId =
        message.senderId === me ? message.recipientId : message.senderId;
      queryClient.setQueryData<Message[]>(
        ["chat", "messages", otherId],
        (current) => appendUnique(current, message),
      );
      void queryClient.invalidateQueries({
        queryKey: ["chat", "conversations"],
      });
    };
    const onDisconnect = (reason: string) => {
      if (reason !== "io server disconnect") return;
      void queryClient
        .fetchQuery({
          queryKey: ["chat", "conversations"],
          queryFn: getConversations,
          staleTime: 0,
        })
        .then(() => {
          if (active) socket.connect();
        })
        .catch(() => undefined);
    };
    const onConnect = () => {
      void queryClient.invalidateQueries({ queryKey: ["chat"] });
    };
    socket.on("message:new", onMessage);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      active = false;
      socket.off("message:new", onMessage);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
    };
  }, [conversations.isSuccess, queryClient]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!activeId || !draft.trim() || mutation.isPending) return;
    stickToBottom.current = true;
    mutation.mutate({ recipientId: activeId, text: draft.trim() });
  }
  if (conversations.isLoading)
    return (
      <div className="surface grid min-h-[620px] place-items-center rounded-2xl">
        <LoaderCircle className="size-7 animate-spin text-primary" />
      </div>
    );
  if (conversations.error && !conversations.data)
    return (
      <State
        title={t("Couldn’t load conversations")}
        description={conversations.error.message}
        retry={() => void conversations.refetch()}
      />
    );
  if (!conversations.data?.length)
    return (
      <State
        title={t("No conversations yet")}
        description="Conversations begin after a mutual match"
      />
    );

  const filteredConversations = conversations.data.filter((conversation) =>
    conversation.profile.displayName
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase()),
  );

  return (
    <div className="surface grid h-[calc(100dvh-10rem-env(safe-area-inset-bottom))] min-h-[320px] overflow-hidden rounded-2xl md:h-[calc(100dvh-3rem)] lg:h-[calc(100dvh-4rem)] lg:min-h-0 lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside
        className={`${mobileOpen ? "hidden" : "flex"} min-h-0 min-w-0 flex-col border-r bg-card lg:flex`}
      >
        <div className="border-b p-5">
          <div className="flex items-center justify-between">
            <h1 className="font-heading text-3xl">{t("Messages")}</h1>
            <span className="text-xs text-muted-foreground">
              {conversations.data.length} {t("matches")}
            </span>
          </div>
          <label className="mt-4 flex h-10 items-center gap-2 rounded-lg border bg-card px-3">
            <Search className="size-4 text-muted-foreground" />
            <span className="sr-only">{t("Search conversations")}</span>
            <input
              placeholder={t("Search conversations")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {filteredConversations.map((conversation) => (
            <button
              type="button"
              key={conversation.matchId}
              onClick={() => {
                setSelectedId(conversation.profile.userId);
                setMobileOpen(true);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors",
                activeId === conversation.profile.userId
                  ? "bg-muted"
                  : "hover:bg-muted/60",
              )}
            >
              <Avatar
                name={conversation.profile.displayName}
                url={conversation.profile.photoUrl}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-medium">
                    {conversation.profile.displayName}
                  </p>
                  <span className="text-xs text-muted-foreground">
                    {conversation.compatibilityScore}%
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {conversation.lastMessage?.text ?? "You matched — say hello"}
                </p>
              </div>
            </button>
          ))}
          {!filteredConversations.length ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              {t("No conversations match")} «{search}»
            </p>
          ) : null}
        </div>
      </aside>
      <section
        className={`${mobileOpen ? "flex" : "hidden"} min-h-0 min-w-0 flex-col bg-background lg:flex`}
      >
        {active ? (
          <>
            <header className="flex h-20 items-center gap-3 border-b px-4 sm:px-6">
              <button
                onClick={() => setMobileOpen(false)}
                className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-muted lg:hidden"
                aria-label={t("Back to conversations")}
              >
                <ArrowLeft className="size-5" />
              </button>
              <Avatar
                name={active.profile.displayName}
                url={active.profile.photoUrl}
              />
              <div className="min-w-0">
                <h2 className="truncate font-medium">
                  {active.profile.displayName}
                </h2>
                <p className="text-xs text-primary">
                  {active.compatibilityScore}
                  {t("% compatibility · matched")}
                </p>
              </div>
            </header>
            <div
              ref={messageList}
              role="log"
              aria-label={t("Messages")}
              aria-live="polite"
              aria-relevant="additions"
              onScroll={(event) => {
                const list = event.currentTarget;
                stickToBottom.current =
                  list.scrollHeight - list.scrollTop - list.clientHeight < 80;
              }}
              className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6"
            >
              <div className="mx-auto mb-6 max-w-md rounded-lg bg-muted p-3 text-center text-xs leading-5 text-muted-foreground">
                <Sun
                  className="mr-1 inline size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                {t("You both chose to connect")}
              </div>
              {messages.isLoading ? (
                <LoaderCircle className="mx-auto size-6 animate-spin text-primary" />
              ) : messages.error && !messages.data ? (
                <div className="py-10 text-center" role="alert">
                  <p className="text-sm font-medium">
                    {t("Couldn’t load messages")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t(messages.error.message)}
                  </p>
                  <button
                    type="button"
                    onClick={() => void messages.refetch()}
                    className="mt-4 rounded-lg border bg-card px-4 py-2 text-xs font-medium"
                  >
                    {t("Try again")}
                  </button>
                </div>
              ) : messages.data?.length ? (
                messages.data.map((message) => (
                  <Bubble
                    key={message.id}
                    message={message}
                    mine={message.senderId === getSessionUserId()}
                  />
                ))
              ) : (
                <div className="py-10 text-center">
                  <MessageCircle className="mx-auto size-7 text-primary" />
                  <p className="mt-3 text-sm font-medium">
                    {t("Your conversation starts here")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("Ask about something from their profile.")}
                  </p>
                </div>
              )}
            </div>
            <form
              onSubmit={submit}
              className="flex items-end gap-2 border-t bg-card p-3 sm:p-4"
            >
              <label className="flex min-h-11 min-w-0 flex-1 items-center rounded-2xl border bg-card px-4">
                <span className="sr-only">
                  {t("Message")}
                  {active.profile.displayName}
                </span>
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  rows={1}
                  placeholder={t("Type a message…")}
                  maxLength={2000}
                  disabled={mutation.isPending}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  className="max-h-28 min-h-6 w-full resize-none bg-transparent py-2 text-sm outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={!draft.trim() || mutation.isPending}
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
                aria-label={t("Send message")}
              >
                {mutation.isPending ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </button>
            </form>
            <p className="border-t px-4 py-2 text-xs text-muted-foreground">
              {t("Enter to send · Shift+Enter for a new line")}
            </p>
            {mutation.error ? (
              <p
                role="alert"
                className="border-t bg-destructive/10 px-4 py-2 text-xs text-destructive"
              >
                {t(mutation.error.message)}
              </p>
            ) : null}
          </>
        ) : null}
      </section>
    </div>
  );
}

function appendUnique(current: Message[] | undefined, message: Message) {
  return current?.some((item) => item.id === message.id)
    ? current
    : [...(current ?? []), message];
}

function Avatar({ name, url }: { name: string; url: string | null }) {
  return (
    <div className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-muted font-medium text-primary">
      {url ? (
        <Image src={url} alt="" fill sizes="44px" className="object-cover" />
      ) : (
        name[0]
      )}
    </div>
  );
}
function Bubble({ message, mine }: { message: Message; mine: boolean }) {
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-6",
          mine
            ? "rounded-br-md bg-primary text-primary-foreground"
            : "rounded-bl-md border bg-card",
        )}
      >
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          {message.text}
        </p>
        <p
          className={cn(
            "mt-1 flex items-center justify-end gap-1 text-xs",
            mine ? "text-primary-foreground/80" : "text-muted-foreground",
          )}
        >
          {new Date(message.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
}
function State({
  title,
  description,
  retry,
}: {
  title: string;
  description: string;
  retry?: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="surface grid min-h-[620px] place-items-center rounded-2xl p-8 text-center">
      <div>
        <MessageCircle className="mx-auto size-8 text-primary" />
        <h2 className="font-heading mt-4 text-3xl">{t(title)}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t(description)}</p>
        {retry ? (
          <button
            type="button"
            onClick={retry}
            className="mt-4 min-h-11 rounded-lg border px-4 text-sm"
          >
            {t("Try again")}
          </button>
        ) : (
          <Link
            href="/discover"
            className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-primary"
          >
            {t("Discover people →")}
          </Link>
        )}
      </div>
    </div>
  );
}
