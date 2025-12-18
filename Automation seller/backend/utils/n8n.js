const axios = require('axios');

class N8NService {
  constructor() {
    this.baseURL = process.env.N8N_WEBHOOK_URL || 'http://localhost:5678/webhook';
    this.apiKey = process.env.N8N_API_KEY;
  }

  // Deploy workflow to n8n
  async deployWorkflow(workflowData, userConfig = {}) {
    try {
      // Merge user configuration with workflow data
      const configuredWorkflow = {
        ...workflowData,
        ...userConfig
      };

      const response = await axios.post(`${this.baseURL}/workflow`, configuredWorkflow, {
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'X-N8N-API-KEY': this.apiKey })
        }
      });

      return {
        success: true,
        workflowId: response.data.workflowId,
        executionId: response.data.executionId
      };
    } catch (error) {
      console.error('N8N deployment error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || error.message
      };
    }
  }

  // Update existing workflow
  async updateWorkflow(workflowId, workflowData, userConfig = {}) {
    try {
      const configuredWorkflow = {
        ...workflowData,
        ...userConfig
      };

      const response = await axios.put(`${this.baseURL}/workflow/${workflowId}`, configuredWorkflow, {
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'X-N8N-API-KEY': this.apiKey })
        }
      });

      return {
        success: true,
        workflowId: response.data.workflowId,
        executionId: response.data.executionId
      };
    } catch (error) {
      console.error('N8N update error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || error.message
      };
    }
  }

  // Execute workflow
  async executeWorkflow(workflowId, data = {}) {
    try {
      const response = await axios.post(`${this.baseURL}/workflow/${workflowId}/execute`, data, {
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'X-N8N-API-KEY': this.apiKey })
        }
      });

      return {
        success: true,
        executionId: response.data.executionId,
        result: response.data
      };
    } catch (error) {
      console.error('N8N execution error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || error.message
      };
    }
  }

  // Get workflow status
  async getWorkflowStatus(workflowId) {
    try {
      const response = await axios.get(`${this.baseURL}/workflow/${workflowId}/status`, {
        headers: {
          ...(this.apiKey && { 'X-N8N-API-KEY': this.apiKey })
        }
      });

      return {
        success: true,
        status: response.data.status,
        lastExecution: response.data.lastExecution
      };
    } catch (error) {
      console.error('N8N status check error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || error.message
      };
    }
  }

  // Delete workflow
  async deleteWorkflow(workflowId) {
    try {
      await axios.delete(`${this.baseURL}/workflow/${workflowId}`, {
        headers: {
          ...(this.apiKey && { 'X-N8N-API-KEY': this.apiKey })
        }
      });

      return { success: true };
    } catch (error) {
      console.error('N8N delete error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || error.message
      };
    }
  }
}

module.exports = new N8NService();
