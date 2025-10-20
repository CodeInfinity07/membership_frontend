import { useState } from "react";
import { TaskControlCard } from "@/components/task-control-card";
import { ProgressCard } from "@/components/progress-card";
import { BotList } from "@/components/bot-list";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { UserCog, Info } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Bot, TaskState } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function NameChangePage() {
  const { toast } = useToast();
  const [names, setNames] = useState("");
  
  const { data: taskState } = useQuery<TaskState>({
    queryKey: ['/api/name-change/status'],
    refetchInterval: 2000,
  });

  const { data: membershipResults } = useQuery<{ members: Bot[], nonMembers: Bot[] }>({
    queryKey: ['/api/membership/results'],
  });

  const startMutation = useMutation({
    mutationFn: () => {
      const namesList = names.split('\n').filter(n => n.trim());
      return apiRequest('POST', '/api/name-change/start', { names: namesList });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/name-change/status'] });
      toast({ title: "Name change started" });
    },
    onError: () => {
      toast({ title: "Failed to start name change", variant: "destructive" });
    },
  });

  const stopMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/name-change/stop'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/name-change/status'] });
      toast({ title: "Name change stopped" });
    },
    onError: () => {
      toast({ title: "Failed to stop name change", variant: "destructive" });
    },
  });

  const isRunning = taskState?.status === 'running';
  const progress = taskState?.progress || { completed: 0, processing: 0, failed: 0, total: 0 };
  const results = taskState?.bots || [];
  const namesList = names.split('\n').filter(n => n.trim());
  const eligibleCount = membershipResults?.members?.length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-2">Name Change</h1>
        <p className="text-muted-foreground">Change bot names in rotation</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TaskControlCard
          title="Name Change Control"
          status={isRunning ? "Running" : "Idle"}
          onStart={() => startMutation.mutate()}
          onStop={() => stopMutation.mutate()}
          isRunning={isRunning}
          icon={UserCog}
          iconColor="bg-info/20 text-info"
        >
          <div className="space-y-2">
            <Label htmlFor="names" className="text-xs text-muted-foreground uppercase">
              Names List (one per line)
            </Label>
            <Textarea
              id="names"
              value={names}
              onChange={(e) => setNames(e.target.value)}
              placeholder="Enter names, one per line...&#10;Example:&#10;Alice&#10;Bob&#10;Charlie"
              className="font-mono text-sm min-h-[120px] resize-none"
              data-testid="input-names"
            />
          </div>
        </TaskControlCard>

        <div className="space-y-4">
          <ProgressCard
            completed={progress.completed}
            processing={progress.processing}
            failed={progress.failed}
            total={progress.total}
          />

          <Card>
            <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-success/20 text-success">
                <Info className="h-4 w-4" />
              </div>
              <CardTitle className="text-base">Name Rotation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-md bg-muted p-3">
                <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                  Names in Rotation
                </div>
                <div className="font-semibold font-mono" data-testid="text-names-count">
                  {namesList.length}
                </div>
              </div>
              <div className="rounded-md bg-muted p-3">
                <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                  Eligible Bots
                </div>
                <div className="font-semibold font-mono" data-testid="text-eligible-count">
                  {eligibleCount}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <BotList
        title="Name Change Results"
        bots={results}
        emptyMessage="Start name change to see results"
        iconColor="bg-info/20 text-info"
      />
    </div>
  );
}
