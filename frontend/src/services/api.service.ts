import axios from 'axios';
import { ProcessInvoiceResponse } from '../types/invoice.types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'multipart/form-data',
  },
});

/**
 * Process an invoice file.
 * @param includeRaw - if true, response includes rawApiResponse (exact API payload); makes response much larger
 */
export async function processInvoice(file: File, includeRaw = false): Promise<ProcessInvoiceResponse> {
  const formData = new FormData();
  formData.append('invoice', file);
  const url = includeRaw ? '/api/invoices/process?includeRaw=1' : '/api/invoices/process';

  try {
    const response = await apiClient.post<ProcessInvoiceResponse>(
      url,
      formData
    );
    return response.data;
  } catch (error: any) {
    if (error.response) {
      // Server responded with error
      return {
        success: false,
        error: error.response.data?.error || 'Failed to process invoice',
      };
    } else if (error.request) {
      // Request made but no response
      return {
        success: false,
        error: 'No response from server. Please check if the backend is running.',
      };
    } else {
      // Error setting up request
      return {
        success: false,
        error: error.message || 'An unexpected error occurred',
      };
    }
  }
}

/**
 * Check if API is healthy
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const response = await apiClient.get('/health');
    return response.status === 200;
  } catch {
    return false;
  }
}
