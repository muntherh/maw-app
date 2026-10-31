"use client";

import { useParams } from "next/navigation";
import MessagesView from "@/components/platform/Chat";

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  return <MessagesView orderId={id} />;
}
