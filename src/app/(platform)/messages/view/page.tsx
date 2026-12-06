"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import MessagesView from "@/components/platform/Chat";

function Conversation() {
  const id = useSearchParams().get("id") ?? "";
  return <MessagesView orderId={id} />;
}

export default function ConversationPage() {
  return (
    <Suspense>
      <Conversation />
    </Suspense>
  );
}
