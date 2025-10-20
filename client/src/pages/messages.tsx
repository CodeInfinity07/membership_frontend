import { useState, useEffect } from "react";
import { TaskControlCard } from "@/components/task-control-card";
import { ProgressCard } from "@/components/progress-card";
import { BotList } from "@/components/bot-list";
import { MessageSquare } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Bot, TaskState } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function MessagesPage() {
  const { toast } = useToast();
  
  const { data: taskState } = useQuery<TaskState>({
    queryKey: ['/api/message-task/status'],
    refetchInterval: 2000,
  });

  const startMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/message-task/start'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/message-task/status'] });
      toast({ title: "Message task started" });
    },
    onError: () => {
      toast({ title: "Failed to start task", variant: "destructive" });
    },
  });

  const stopMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/message-task/stop'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/message-task/status'] });
      toast({ title: "Message task stopped" });
    },
    onError: () => {
      toast({ title: "Failed to stop task", variant: "destructive" });
    },
  });

  const isRunning = taskState?.status === 'running';
  const progress = taskState?.progress || { completed: 0, processing: 0, failed: 0, total: 0 };
  const bots = taskState?.bots || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-2">Messages Task</h1>
        <p className="text-muted-foreground">Send messages using eligible bots</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TaskControlCard
          title="Message Task"
          status={isRunning ? "Running" : "Idle"}
          onStart={() => startMutation.mutate()}
          onStop={() => stopMutation.mutate()}
          isRunning={isRunning}
          icon={MessageSquare}
          iconColor="bg-success/20 text-success"
        />

        <ProgressCard
          completed={progress.completed}
          processing={progress.processing}
          total={progress.total}
        />
      </div>

      <BotList
        title="Eligible Bots"
        bots={bots}
        emptyMessage="Run membership check first"
        iconColor="bg-success/20 text-success"
      />
    </div>
  );
}
