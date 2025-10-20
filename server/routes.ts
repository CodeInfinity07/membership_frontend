import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import type { Bot } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Message Task (note: original uses /api/message-task/*)
  app.post("/api/message-task/start", async (req, res) => {
    try {
      const memberBots = await storage.getMemberBots();
      await storage.updateTaskState('messages', {
        status: 'running',
        progress: { completed: 0, processing: memberBots.length, failed: 0, total: memberBots.length },
        bots: memberBots,
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to start message task' });
    }
  });

  app.post("/api/message-task/stop", async (req, res) => {
    try {
      await storage.updateTaskState('messages', { status: 'stopped' });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to stop message task' });
    }
  });

  app.get("/api/message-task/status", async (req, res) => {
    try {
      const state = await storage.getTaskState('messages');
      res.json(state);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get message task status' });
    }
  });

  // Mic Task (note: original uses /api/mic-task/*)
  app.post("/api/mic-task/start", async (req, res) => {
    try {
      const memberBots = await storage.getMemberBots();
      await storage.updateTaskState('mic', {
        status: 'running',
        progress: { completed: 0, processing: memberBots.length, failed: 0, total: memberBots.length },
        bots: memberBots,
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to start mic task' });
    }
  });

  app.post("/api/mic-task/stop", async (req, res) => {
    try {
      await storage.updateTaskState('mic', { status: 'stopped' });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to stop mic task' });
    }
  });

  app.get("/api/mic-task/status", async (req, res) => {
    try {
      const state = await storage.getTaskState('mic');
      res.json(state);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get mic task status' });
    }
  });

  // Name Change Task
  app.post("/api/name-change/start", async (req, res) => {
    try {
      const { names } = req.body;
      if (!names || !Array.isArray(names) || names.length === 0) {
        return res.status(400).json({ error: 'Names list is required' });
      }
      
      const memberBots = await storage.getMemberBots();
      await storage.updateTaskState('nameChange', {
        status: 'running',
        progress: { completed: 0, processing: names.length, failed: 0, total: names.length },
        bots: memberBots,
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to start name change' });
    }
  });

  app.post("/api/name-change/stop", async (req, res) => {
    try {
      await storage.updateTaskState('nameChange', { status: 'stopped' });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to stop name change' });
    }
  });

  app.get("/api/name-change/status", async (req, res) => {
    try {
      const state = await storage.getTaskState('nameChange');
      res.json(state);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get name change status' });
    }
  });

  // Loader Task
  app.post("/api/loader/connect", async (req, res) => {
    try {
      const { clubCode, botCount } = req.body;
      if (!clubCode) {
        return res.status(400).json({ error: 'Club code is required' });
      }

      const allBots = await storage.getBots();
      const botsToConnect = botCount ? allBots.slice(0, parseInt(botCount)) : allBots;
      
      const connectedBots = botsToConnect.map(bot => ({ ...bot, status: 'connected' as const }));
      
      await storage.updateTaskState('loader', {
        status: 'running',
        progress: { completed: connectedBots.length, processing: 0, failed: 0, total: connectedBots.length },
        bots: connectedBots,
      });
      res.json({ success: true, connected: connectedBots.length });
    } catch (error) {
      res.status(500).json({ error: 'Failed to connect bots' });
    }
  });

  app.post("/api/loader/join", async (req, res) => {
    try {
      const state = await storage.getTaskState('loader');
      if (!state.bots || state.bots.length === 0) {
        return res.status(400).json({ error: 'No bots connected' });
      }

      const joiningBots = state.bots.map(bot => ({ ...bot, status: 'joining' as const }));
      await storage.updateTaskState('loader', {
        status: 'running',
        progress: state.progress,
        bots: joiningBots,
      });

      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to join club' });
    }
  });

  app.post("/api/loader/stop", async (req, res) => {
    try {
      await storage.updateTaskState('loader', { 
        status: 'stopped',
        progress: { completed: 0, processing: 0, failed: 0, total: 0 },
        bots: [],
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to stop loader' });
    }
  });

  app.get("/api/loader/status", async (req, res) => {
    try {
      const state = await storage.getTaskState('loader');
      res.json(state);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get loader status' });
    }
  });

  // Membership Check (note: original uses /api/membership/start instead of check)
  app.post("/api/membership/start", async (req, res) => {
    try {
      const { clubCode } = req.body;
      
      // Get all bots from storage (in real implementation, bots would be loaded from file/database)
      const allBots = await storage.getBots();
      
      // Simulate membership check (in real implementation, this would call Telegram API)
      const members: Bot[] = [];
      const nonMembers: Bot[] = [];

      allBots.forEach((bot, index) => {
        const isMember = Math.random() > 0.5;
        const updatedBot: Bot = {
          ...bot,
          status: isMember ? 'member' : 'non-member',
          msgPerm: isMember ? Math.random() > 0.3 : false,
          micPerm: isMember ? Math.random() > 0.3 : false,
        };
        
        if (updatedBot.status === 'member') {
          members.push(updatedBot);
        } else {
          nonMembers.push(updatedBot);
        }
      });

      await storage.setMembershipResults(members, nonMembers);
      await storage.updateTaskState('membership', {
        status: 'idle',
        progress: { completed: allBots.length, processing: 0, failed: 0, total: allBots.length },
        bots: [...members, ...nonMembers],
      });

      // Calculate permissions stats
      const msgPerms = members.filter(b => b.msgPerm).length;
      const micPerms = members.filter(b => b.micPerm).length;
      const bothPerms = members.filter(b => b.msgPerm && b.micPerm).length;
      const noPerms = members.filter(b => !b.msgPerm && !b.micPerm).length;

      res.json({ 
        success: true, 
        members: members.length, 
        nonMembers: nonMembers.length,
        msgPerms,
        micPerms,
        bothPerms,
        noPerms,
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to check membership' });
    }
  });

  app.get("/api/membership/status", async (req, res) => {
    try {
      const reload = req.query.reload === 'true';
      const state = await storage.getTaskState('membership');
      
      // If reload is requested, could refresh data here
      if (reload) {
        // In real implementation, this would reload from external source
      }
      
      res.json(state);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get membership status' });
    }
  });

  app.get("/api/membership/results", async (req, res) => {
    try {
      const members = await storage.getMemberBots();
      const nonMembers = await storage.getNonMemberBots();
      res.json({ members, nonMembers });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get membership results' });
    }
  });

  // Config endpoints
  app.get("/api/config/club-code", async (req, res) => {
    try {
      // In real implementation, this would get from storage/config
      res.json({ clubCode: '' });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get club code' });
    }
  });

  app.post("/api/config/club-code", async (req, res) => {
    try {
      const { clubCode } = req.body;
      if (!clubCode) {
        return res.status(400).json({ error: 'Club code is required' });
      }
      // In real implementation, this would save to storage/config
      res.json({ success: true, clubCode });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update club code' });
    }
  });

  // Load tokens from file (stub)
  app.post("/api/tokens/upload", async (req, res) => {
    try {
      const { tokens } = req.body;
      if (!tokens || !Array.isArray(tokens)) {
        return res.status(400).json({ error: 'Tokens array is required' });
      }
      res.json({ success: true, count: tokens.length });
    } catch (error) {
      res.status(500).json({ error: 'Failed to upload tokens' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
