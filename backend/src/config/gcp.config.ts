import { DocumentProcessorServiceClient } from '@google-cloud/documentai';
import * as dotenv from 'dotenv';

dotenv.config();

export interface GCPConfig {
  projectId: string;
  location: string;
  processorId: string;
  credentialsPath?: string;
}

/**
 * Load and validate Google Cloud Platform configuration
 */
export function loadGCPConfig(): GCPConfig {
  const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
  const location = process.env.GOOGLE_CLOUD_LOCATION || 'us';
  const processorId = process.env.DOCUMENT_AI_PROCESSOR_ID;
  const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

  if (!projectId) {
    throw new Error('GOOGLE_CLOUD_PROJECT_ID environment variable is required');
  }

  if (!processorId) {
    throw new Error('DOCUMENT_AI_PROCESSOR_ID environment variable is required');
  }

  return {
    projectId,
    location,
    processorId,
    credentialsPath,
  };
}

/**
 * Initialize Document AI client
 */
export function createDocumentAIClient(location: string): DocumentProcessorServiceClient {
  const apiEndpoint = `${location}-documentai.googleapis.com`;
  
  return new DocumentProcessorServiceClient({
    apiEndpoint,
  });
}
