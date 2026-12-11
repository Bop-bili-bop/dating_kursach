export function clearSentDraft(
  drafts: Record<string, string>,
  recipientId: string,
  sentText: string,
) {
  return drafts[recipientId]?.trim() === sentText
    ? { ...drafts, [recipientId]: "" }
    : drafts;
}
