import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { z } from "zod";

const messageSchema = z.object({
  message: z.string().trim().min(1, "Message cannot be empty").max(1000, "Message must be less than 1000 characters"),
});

interface LiveChatProps {
  conversationId?: string;
  customerId?: string;
  orderId?: string;
  senderType: "customer" | "staff";
  senderId?: string;
}

export function LiveChat({ conversationId, customerId, orderId, senderType, senderId }: LiveChatProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const [currentConversationId, setCurrentConversationId] = useState(conversationId);
  const [isOpen, setIsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: messages = [] } = useQuery({
    queryKey: ["chat-messages", currentConversationId],
    queryFn: async () => {
      if (!currentConversationId) return [];
      const { data, error } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("conversation_id", currentConversationId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!currentConversationId,
    refetchInterval: 3000,
  });

  useEffect(() => {
    if (!currentConversationId) return;

    const channel = supabase
      .channel(`chat:${currentConversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `conversation_id=eq.${currentConversationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["chat-messages", currentConversationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentConversationId, queryClient]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const createConversation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("chat_conversations")
        .insert({
          customer_id: customerId,
          order_id: orderId,
          status: "active",
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setCurrentConversationId(data.id);
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (text: string) => {
      // Validate message input
      const validationResult = messageSchema.safeParse({ message: text });

      if (!validationResult.success) {
        const errors = validationResult.error.errors.map(e => e.message).join(", ");
        throw new Error(errors);
      }

      // Check rate limit (20 messages per 5 minutes per user)
      const identifier = `chat_${senderId || 'anonymous'}`;
      const { data: canProceed } = await supabase.rpc('check_rate_limit' as any, {
        _identifier: identifier,
        _action: 'send_message',
        _max_attempts: 20,
        _window_minutes: 5
      });

      if (!canProceed) {
        throw new Error("Too many messages. Please wait a moment before sending more.");
      }

      if (!currentConversationId && !conversationId) {
        const conv = await createConversation.mutateAsync();
        const { error } = await supabase.from("chat_messages").insert({
          conversation_id: conv.id,
          sender_type: senderType,
          sender_id: senderId,
          message: text,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from("chat_messages").insert({
          conversation_id: currentConversationId || conversationId,
          sender_type: senderType,
          sender_id: senderId,
          message: text,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ["chat-messages"] });
    },
    onError: () => {
      toast({ title: "Failed to send message", variant: "destructive" });
    },
  });

  const handleSend = () => {
    if (!message.trim()) return;
    sendMessageMutation.mutate(message);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="fixed bottom-4 right-4 h-14 w-14 rounded-full shadow-lg">
          <MessageCircle className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg flex flex-col">
        <SheetHeader>
          <SheetTitle>Live Chat Support</SheetTitle>
        </SheetHeader>

        <ScrollArea ref={scrollRef} className="flex-1 pr-4 mt-4">
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender_type === senderType ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${
                    msg.sender_type === senderType
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  <p className="text-sm">{msg.message}</p>
                  <p className="text-xs opacity-70 mt-1">
                    {new Date(msg.created_at).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="flex gap-2 mt-4">
          <Input
            placeholder="Type a message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSend()}
          />
          <Button onClick={handleSend} disabled={!message.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
