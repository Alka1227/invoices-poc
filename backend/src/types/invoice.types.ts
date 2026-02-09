/**
 * Types for Invoice Parser entities and responses
 */

export interface InvoiceEntity {
  type: string;
  mentionText: string;
  confidence: number;
  normalizedValue?: {
    moneyValue?: {
      currencyCode: string;
      units: string;
      nanos: number;
    };
    dateValue?: {
      year: number;
      month: number;
      day: number;
    };
    text?: string;
  };
}

export interface ProcessedInvoice {
  invoiceNumber?: string;
  supplierName?: string;
  supplierAddress?: string;
  supplierEmail?: string;
  supplierPhone?: string;
  invoiceDate?: string;
  dueDate?: string;
  totalAmount?: {
    amount: number;
    currency: string;
  };
  netAmount?: {
    amount: number;
    currency: string;
  };
  taxAmount?: {
    amount: number;
    currency: string;
  };
  taxRate?: number;
  lineItems?: InvoiceLineItem[];
  paymentTerms?: string;
  purchaseOrder?: string;
  receiverName?: string;
  receiverAddress?: string;
  entities: InvoiceEntity[];
  /** Raw document from Document AI (may not be JSON-serializable) */
  rawResponse?: any;
  /** Exact JSON-serializable copy of what the Document AI API returns (document + entities) */
  rawApiResponse?: Record<string, unknown>;
}

export interface InvoiceLineItem {
  description?: string;
  productCode?: string;
  quantity?: number;
  unit?: string;
  unitPrice?: {
    amount: number;
    currency: string;
  };
  lineAmount?: {
    amount: number;
    currency: string;
  };
  rawText?: string;
}

export interface ProcessInvoiceRequest {
  file: Express.Multer.File;
}

export interface ProcessInvoiceResponse {
  success: boolean;
  data?: ProcessedInvoice;
  error?: string;
}
