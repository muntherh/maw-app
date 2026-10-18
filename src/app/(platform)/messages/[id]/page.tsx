"use client";

import { useParams } from "next/navigation";
import Chat from "@/components/platform/Chat";

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  return <Chat orderId={id} />;
}
