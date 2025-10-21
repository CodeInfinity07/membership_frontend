import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressCard } from "@/components/progress-card";
import { BotList } from "@/components/bot-list";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Link as LinkIcon, LogIn, LogOut } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Bot } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface LoaderBot extends Bot {
  connecting?: boolean;
  connected?: boolean;
  joining?: boolean;
  joined?: boolean;
  failed?: boolean;
}

interface LoaderStatusResponse {
  success: boolean;
  loaderStatus: {
    isRunning: boolean;
    isConnecting: boolean;
    isJoining: boolean;
    totalBots: number;
    availableBots: number;
    connected: number;
    joined: number;
    failed: number;
    clubCode: string;
    bots: LoaderBot[];
    sourceFile: string;
    activeConnections: any[];
  };
}

export default function LoaderPage() {
  const { toast } = useToast();
  const [clubCode, setClubCode] = useState("2341357");
  const [botCount, setBotCount] = useState("");
  
  const { data: response } = useQuery<LoaderStatusResponse>({
    queryKey: ['/api/loader/status'],
    refetchInterval: 2000,
  });

  const loaderStatus = response?.loaderStatus;

  const connectMutation = useMutation({
    mutationFn: () => {
      const payload: any = { clubCode };
      if (botCount.trim()) {
        payload.botCount = parseInt(botCount);
      }
      return apiRequest('POST', '/api/loader/connect', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/loader/status'] });
      toast({ title: "Bots connecting" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to connect bots", 
        description: error.message || "Unknown error",
        variant: "destructive" 
      });
    },
  });

  const joinMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/loader/join'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/loader/status'] });
      toast({ title: "Joining club" });
    },
    onError: () => {
      toast({ title: "Failed to join club", variant: "destructive" });
    },
  });

  const stopMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/loader/stop'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/loader/status'] });
      toast({ title: "Loader stopped" });
    },
    onError: () => {
      toast({ title: "Failed to stop loader", variant: "destructive" });
    },
  });

  const bots = loaderStatus?.bots || [];
  const isRunning = loaderStatus?.isRunning || false;
  const isConnecting = loaderStatus?.isConnecting || false;
  const isJoining = loaderStatus?.isJoining || false;
  const connected = loaderStatus?.connected || 0;
  const joined = loaderStatus?.joined || 0;
  const failed = loaderStatus?.failed || 0;
  const totalBots = loaderStatus?.totalBots || 0;
  const availableBots = loaderStatus?.availableBots || 0;

  // Determine status text
  let statusText = 'Idle';
  if (isConnecting) statusText = 'Connecting';
  else if (isJoining) statusText = 'Joining Club';
  else if (isRunning) statusText = 'Running';

  // Join button should be enabled when all bots connected and not joining
  const canJoin = isRunning && !isJoining && connected > 0 && connected === totalBots;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-2">Bot Loader</h1>
        <p className="text-muted-foreground">Connect bots to groups</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card data-testid="card-loader-control">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-info/20 text-info">
              <User className="h-4 w-4" />
            </div>
            <CardTitle className="text-base">Loader Control</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="clubCode" className="text-xs text-muted-foreground uppercase">
                Club Code
              </Label>
              <Input
                id="clubCode"
                type="text"
                value={clubCode}
                onChange={(e) => setClubCode(e.target.value)}
                placeholder="Enter club code..."
                className="font-mono"
                data-testid="input-club-code"
                disabled={isRunning}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="botCount" className="text-xs text-muted-foreground uppercase">
                Number of Bots (leave empty for all)
              </Label>
              <Input
                id="botCount"
                type="number"
                value={botCount}
                onChange={(e) => setBotCount(e.target.value)}
                placeholder="e.g., 50"
                min="1"
                className="font-mono"
                data-testid="input-bot-count"
                disabled={isRunning}
              />
            </div>

            <div className="rounded-md bg-muted p-3">
              <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                Status
              </div>
              <div className="font-semibold font-mono" data-testid="text-loader-status">
                {statusText}
              </div>
            </div>

            <div className="space-y-2">
              <Button
                onClick={() => connectMutation.mutate()}
                disabled={isRunning || connectMutation.isPending || !clubCode.trim()}
                className="w-full"
                variant="default"
                data-testid="button-connect"
              >
                <LinkIcon className="h-4 w-4 mr-2" />
                {connectMutation.isPending ? "Connecting..." : "Connect Bots"}
              </Button>

              <Button
                onClick={() => joinMutation.mutate()}
                disabled={!canJoin || joinMutation.isPending}
                className="w-full"
                variant="default"
                data-testid="button-join"
              >
                <LogIn className="h-4 w-4 mr-2" />
                {joinMutation.isPending ? "Joining..." : "Join Club"}
              </Button>

              <Button
                onClick={() => stopMutation.mutate()}
                disabled={!isRunning || stopMutation.isPending}
                className="w-full"
                variant="destructive"
                data-testid="button-stop"
              >
                <LogOut className="h-4 w-4 mr-2" />
                {stopMutation.isPending ? "Stopping..." : "Stop & Leave"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <ProgressCard
            completed={joined}
            processing={connected}
            total={Math.max(totalBots, 1)}
          />

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Connection Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-md bg-muted p-3">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                    Connected
                  </div>
                  <div className="font-semibold font-mono text-info" data-testid="text-connected">
                    {connected}
                  </div>
                </div>
                <div className="rounded-md bg-muted p-3">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                    Joined
                  </div>
                  <div className="font-semibold font-mono text-success" data-testid="text-joined">
                    {joined}
                  </div>
                </div>
                <div className="rounded-md bg-muted p-3">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                    Total
                  </div>
                  <div className="font-semibold font-mono" data-testid="text-total">
                    {totalBots}
                  </div>
                </div>
                <div className="rounded-md bg-muted p-3">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                    Failed
                  </div>
                  <div className="font-semibold font-mono text-destructive" data-testid="text-failed">
                    {failed}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-md bg-muted p-3">
                <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                  Target Club
                </div>
                <div className="font-semibold font-mono" data-testid="text-target-club">
                  {loaderStatus?.clubCode || 'Not Set'}
                </div>
              </div>
              <div className="rounded-md bg-muted p-3">
                <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                  Available Bots
                </div>
                <div className="font-semibold font-mono" data-testid="text-available-bots">
                  {availableBots > 0 ? `${totalBots} / ${availableBots}` : availableBots}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <BotList
        title="Bot Status"
        bots={bots}
        emptyMessage="Click 'Connect Bots' to begin"
        iconColor="bg-info/20 text-info"
      />
    </div>
  );
}