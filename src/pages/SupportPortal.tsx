import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Headphones, MessageSquare, Clock, CheckCircle, AlertCircle, XCircle } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function SupportPortal() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [newMessage, setNewMessage] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const { data: hasAccess, isLoading: roleLoading } = useQuery({
    queryKey: ["support-access", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "manager",
      });
      return data || false;
    },
    enabled: !!user,
  });

  const { data: tickets, refetch } = useQuery({
    queryKey: ["support-tickets", filterStatus],
    queryFn: async () => {
      let query = supabase
        .from("support_tickets")
        .select("*")
        .order("created_at", { ascending: false });

      if (filterStatus !== "all") {
        query = query.eq("status", filterStatus);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!user && hasAccess,
  });

  const { data: messages } = useQuery({
    queryKey: ["support-messages", selectedTicket?.id],
    queryFn: async () => {
      if (!selectedTicket) return [];
      const { data, error } = await supabase
        .from("support_messages")
        .select("*")
        .eq("ticket_id", selectedTicket.id)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!selectedTicket,
  });

  const { data: stats } = useQuery({
    queryKey: ["support-stats"],
    queryFn: async () => {
      const { data, error } = await supabase.from("support_tickets").select("status, priority");

      if (error) throw error;

      return {
        open: data?.filter((t) => t.status === "open").length || 0,
        inProgress: data?.filter((t) => t.status === "in_progress").length || 0,
        resolved: data?.filter((t) => t.status === "resolved").length || 0,
        urgent: data?.filter((t) => t.priority === "urgent").length || 0,
      };
    },
    enabled: !!user && hasAccess,
  });

  const handleSendMessage = async () => {
    if (!selectedTicket || !newMessage.trim()) return;

    const { error } = await supabase.from("support_messages").insert({
      ticket_id: selectedTicket.id,
      sender_id: user?.id,
      sender_type: "agent",
      message: newMessage,
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setNewMessage("");
      refetch();
    }
  };

  const handleUpdateStatus = async (ticketId: string, status: string) => {
    const { error } = await supabase
      .from("support_tickets")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", ticketId);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: `Ticket marked as ${status}` });
      refetch();
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "destructive";
      case "high":
        return "default";
      case "medium":
        return "secondary";
      default:
        return "outline";
    }
  };

  if (authLoading || roleLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!user || !hasAccess) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="relative border-b bg-gradient-primary overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]" />
        <div className="container relative mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm shadow-glow">
              <Headphones className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Support Command Center</h1>
              <p className="text-white/90 mt-1">Manage customer inquiries and live support</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid gap-6 md:grid-cols-4 mb-6">
          <Card className="bg-gradient-to-br from-chart-1 to-chart-1/80">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-white">Open Tickets</div>
                  <div className="text-3xl font-bold text-white">{stats?.open || 0}</div>
                </div>
                <Clock className="h-8 w-8 text-white/80" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-chart-2 to-chart-2/80">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-white">In Progress</div>
                  <div className="text-3xl font-bold text-white">{stats?.inProgress || 0}</div>
                </div>
                <MessageSquare className="h-8 w-8 text-white/80" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-chart-3 to-chart-3/80">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-white">Resolved</div>
                  <div className="text-3xl font-bold text-white">{stats?.resolved || 0}</div>
                </div>
                <CheckCircle className="h-8 w-8 text-white/80" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-destructive to-destructive/80">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-white">Urgent</div>
                  <div className="text-3xl font-bold text-white">{stats?.urgent || 0}</div>
                </div>
                <AlertCircle className="h-8 w-8 text-white/80" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-3 gap-6">
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Tickets Queue</CardTitle>
              <div className="flex gap-2 mt-4">
                <Button
                  size="sm"
                  variant={filterStatus === "all" ? "default" : "outline"}
                  onClick={() => setFilterStatus("all")}
                >
                  All
                </Button>
                <Button
                  size="sm"
                  variant={filterStatus === "open" ? "default" : "outline"}
                  onClick={() => setFilterStatus("open")}
                >
                  Open
                </Button>
                <Button
                  size="sm"
                  variant={filterStatus === "in_progress" ? "default" : "outline"}
                  onClick={() => setFilterStatus("in_progress")}
                >
                  Active
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {tickets?.map((ticket: any) => (
                  <div
                    key={ticket.id}
                    className={`p-3 border rounded-lg cursor-pointer hover:bg-accent ${
                      selectedTicket?.id === ticket.id ? "bg-accent" : ""
                    }`}
                    onClick={() => setSelectedTicket(ticket)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="font-semibold text-sm">{ticket.ticket_number}</div>
                      <Badge variant={getPriorityColor(ticket.priority)} className="text-xs">
                        {ticket.priority}
                      </Badge>
                    </div>
                    <div className="text-sm font-medium mb-1">{ticket.subject}</div>
                    <div className="text-xs text-muted-foreground">{ticket.customer_name}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {format(new Date(ticket.created_at), "MMM d, HH:mm")}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-2">
            <CardHeader>
              {selectedTicket ? (
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{selectedTicket.subject}</CardTitle>
                    <div className="text-sm text-muted-foreground mt-1">
                      {selectedTicket.customer_name} • {selectedTicket.customer_email}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleUpdateStatus(selectedTicket.id, "in_progress")}
                    >
                      In Progress
                    </Button>
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleUpdateStatus(selectedTicket.id, "resolved")}
                    >
                      Resolve
                    </Button>
                  </div>
                </div>
              ) : (
                <CardTitle>Select a ticket</CardTitle>
              )}
            </CardHeader>
            <CardContent>
              {selectedTicket ? (
                <>
                  <div className="space-y-4 mb-4 max-h-[400px] overflow-y-auto">
                    <div className="p-3 bg-muted rounded-lg">
                      <div className="text-sm font-medium mb-2">Initial Message</div>
                      <div className="text-sm">{selectedTicket.description}</div>
                    </div>
                    {messages?.map((msg: any) => (
                      <div
                        key={msg.id}
                        className={`p-3 rounded-lg ${
                          msg.sender_type === "agent" ? "bg-primary/10 ml-8" : "bg-muted mr-8"
                        }`}
                      >
                        <div className="text-xs text-muted-foreground mb-1">
                          {msg.sender_type === "agent" ? "You" : selectedTicket.customer_name} •{" "}
                          {format(new Date(msg.created_at), "MMM d, HH:mm")}
                        </div>
                        <div className="text-sm">{msg.message}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Type your response..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      rows={3}
                    />
                    <Button onClick={handleSendMessage}>Send</Button>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  Select a ticket to view conversation
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
