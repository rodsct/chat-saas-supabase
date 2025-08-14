import 'server-only';
import { keys } from './keys';

export interface N8NExecutionResult {
  executionId: string;
  response: string;
  processingTime?: number;
  tokensUsed?: number;
  metadata?: Record<string, any>;
}

export interface N8NChatMessage {
  message: string;
  chatId: string;
  userId: string;
  workflowId?: string;
  timestamp: string;
  context?: {
    previousMessages?: Array<{
      role: 'user' | 'assistant' | 'system';
      content: string;
      timestamp: string;
    }>;
    userProfile?: {
      id: string;
      name?: string;
      subscriptionPlan: string;
    };
  };
}

export class N8NClient {
  private readonly apiUrl: string;
  private readonly apiKey: string;
  private readonly webhookUrl: string;
  private readonly defaultWorkflowId?: string;

  constructor() {
    const env = keys();
    
    this.apiUrl = env.N8N_API_URL || '';
    this.apiKey = env.N8N_API_KEY || '';
    this.webhookUrl = env.N8N_WEBHOOK_URL || '';
    this.defaultWorkflowId = env.N8N_DEFAULT_WORKFLOW_ID;

    if (!this.webhookUrl) {
      console.warn('N8N_WEBHOOK_URL not configured. AI chat functionality will be limited.');
    }
  }

  async processMessage(data: N8NChatMessage): Promise<N8NExecutionResult> {
    if (!this.webhookUrl) {
      throw new Error('N8N webhook URL not configured');
    }

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({
          ...data,
          workflowId: data.workflowId || this.defaultWorkflowId,
        }),
        // 30 second timeout
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        throw new Error(`N8N webhook failed with status ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      return {
        executionId: result.executionId || `exec_${Date.now()}`,
        response: result.response || result.message || 'No response from AI',
        processingTime: result.processingTime,
        tokensUsed: result.tokensUsed || result.tokens,
        metadata: result.metadata || {}
      };

    } catch (error) {
      console.error('N8N processing error:', error);
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('AI processing timed out. Please try again.');
        }
        throw new Error(`AI processing failed: ${error.message}`);
      }
      
      throw new Error('Unknown error occurred during AI processing');
    }
  }

  async getWorkflowStatus(workflowId: string): Promise<{ active: boolean; name?: string }> {
    if (!this.apiUrl || !this.apiKey) {
      return { active: false };
    }

    try {
      const response = await fetch(`${this.apiUrl}/workflows/${workflowId}`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        return { active: false };
      }

      const workflow = await response.json();
      
      return {
        active: workflow.active || false,
        name: workflow.name
      };
    } catch (error) {
      console.error('Error checking workflow status:', error);
      return { active: false };
    }
  }

  async listWorkflows(): Promise<Array<{ id: string; name: string; active: boolean }>> {
    if (!this.apiUrl || !this.apiKey) {
      return [];
    }

    try {
      const response = await fetch(`${this.apiUrl}/workflows`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        return [];
      }

      const workflows = await response.json();
      
      return (workflows.data || workflows).map((workflow: any) => ({
        id: workflow.id,
        name: workflow.name,
        active: workflow.active || false
      }));
    } catch (error) {
      console.error('Error listing workflows:', error);
      return [];
    }
  }

  isConfigured(): boolean {
    return Boolean(this.webhookUrl);
  }
}

// Singleton instance
export const n8nClient = new N8NClient();