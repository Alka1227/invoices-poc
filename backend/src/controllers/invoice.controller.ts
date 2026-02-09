import { Request, Response } from 'express';
import { DocumentAIService } from '../services/documentai.service';
import { ProcessInvoiceResponse } from '../types/invoice.types';

const documentAIService = new DocumentAIService();

/**
 * Process an uploaded invoice file
 */
export async function processInvoice(
  req: Request,
  res: Response
): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        error: 'No file uploaded',
      } as ProcessInvoiceResponse);
      return;
    }

    const file = req.file;
    const mimeType = file.mimetype;

    // Validate MIME type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(mimeType)) {
      res.status(400).json({
        success: false,
        error: `Invalid file type. Allowed types: ${allowedTypes.join(', ')}`,
      } as ProcessInvoiceResponse);
      return;
    }

    // Process the invoice
    const processedInvoice = await documentAIService.processInvoice(
      file.buffer,
      mimeType
    );

    // Don't send rawApiResponse in the main response to keep payload small (~70k lines).
    // User can request it via ?includeRaw=1 to get the exact API response in data.rawApiResponse.
    const includeRaw = req.query.includeRaw === '1' || req.query.includeRaw === 'true';
    const data = includeRaw
      ? processedInvoice
      : (() => {
          const { rawApiResponse: _, ...rest } = processedInvoice;
          return rest;
        })();

    res.json({
      success: true,
      data,
    } as ProcessInvoiceResponse);
  } catch (error: any) {
    console.error('Error processing invoice:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to process invoice',
    } as ProcessInvoiceResponse);
  }
}
