import { DocumentProcessorServiceClient } from '@google-cloud/documentai';
import { ProcessedInvoice, InvoiceEntity, InvoiceLineItem } from '../types/invoice.types';
import { loadGCPConfig, createDocumentAIClient } from '../config/gcp.config';

/**
 * Service for processing invoices using Google Cloud Document AI
 */
export class DocumentAIService {
  private client: DocumentProcessorServiceClient;
  private config: ReturnType<typeof loadGCPConfig>;
  private processorName: string;

  constructor() {
    this.config = loadGCPConfig();
    this.client = createDocumentAIClient(this.config.location);
    this.processorName = `projects/${this.config.projectId}/locations/${this.config.location}/processors/${this.config.processorId}`;
  }

  /**
   * Process an invoice file and extract entities
   */
  async processInvoice(fileBuffer: Buffer, mimeType: string): Promise<ProcessedInvoice> {
    try {
      const request = {
        name: this.processorName,
        rawDocument: {
          content: fileBuffer,
          mimeType: mimeType,
        },
      };

      const [result] = await this.client.processDocument(request);
      const document = result.document;

      if (!document) {
        throw new Error('No document returned from Document AI');
      }

      // Build exact JSON-serializable copy of API response for debugging
      const rawApiResponse = this.documentToPlainObject(document);

      // Extract all entities
      const entities: InvoiceEntity[] = (document.entities || []).map((entity: any) => {
        // Handle mentionText which can be string or object with textSegments
        let mentionText = '';
        if (typeof entity.mentionText === 'string') {
          mentionText = entity.mentionText;
        } else if (entity.textAnchor?.textSegments) {
          // Extract text from textSegments if mentionText is not a string
          mentionText = entity.textAnchor.textSegments
            .map((segment: any) => {
              if (document.text) {
                const startIndex = parseInt(segment.startIndex || '0');
                const endIndex = parseInt(segment.endIndex || '0');
                return document.text.substring(startIndex, endIndex);
              }
              return '';
            })
            .join('');
        }

        return {
          type: entity.type || '',
          mentionText: mentionText,
          confidence: entity.confidence || 0,
          normalizedValue: entity.normalizedValue
            ? {
                moneyValue: entity.normalizedValue.moneyValue,
                dateValue: entity.normalizedValue.dateValue,
                text: entity.normalizedValue.text,
              }
            : undefined,
        };
      });

      // Map entities to structured format
      const processedInvoice = this.mapEntitiesToInvoice(entities, document);
      processedInvoice.rawApiResponse = rawApiResponse;

      return processedInvoice;
    } catch (error: any) {
      throw new Error(`Failed to process invoice: ${error.message}`);
    }
  }

  /**
   * Convert Document AI document to a plain JSON-serializable object (exactly what the API returns).
   */
  private documentToPlainObject(doc: any): Record<string, unknown> {
    const toPlain = (value: any): unknown => {
      if (value === null || value === undefined) return value;
      if (Buffer.isBuffer(value)) return { _type: 'Buffer', base64: value.toString('base64') };
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
      if (typeof value === 'bigint') return Number(value);
      if (typeof value === 'object' && value !== null && typeof (value as any).toNumber === 'function') return (value as any).toNumber();
      if (Array.isArray(value)) return value.map(toPlain);
      if (typeof value === 'object') {
        const obj: Record<string, unknown> = {};
        for (const key of Object.keys(value)) {
          if (key.startsWith('_') || typeof (value as any)[key] === 'function') continue;
          try {
            obj[key] = toPlain((value as any)[key]);
          } catch {
            obj[key] = '[non-serializable]';
          }
        }
        return obj;
      }
      return value;
    };
    return toPlain(doc) as Record<string, unknown>;
  }

  /**
   * Map Document AI entities to structured invoice format
   */
  private mapEntitiesToInvoice(entities: InvoiceEntity[], document: any): ProcessedInvoice {
    const invoice: ProcessedInvoice = {
      entities,
      // rawResponse intentionally omitted: the raw document would make the JSON response huge (1M+ lines)
    };

    // Helper function to find entity by type
    const findEntity = (type: string): InvoiceEntity | undefined => {
      return entities.find((e) => e.type === type);
    };

    // Extract common fields
    const invoiceNumber = findEntity('invoice_id') || findEntity('invoice_number');
    if (invoiceNumber) {
      invoice.invoiceNumber = invoiceNumber.mentionText;
    }

    const supplierName = findEntity('supplier_name') || findEntity('supplier');
    if (supplierName) {
      invoice.supplierName = supplierName.mentionText;
    }

    const supplierAddress = findEntity('supplier_address');
    if (supplierAddress) {
      invoice.supplierAddress = supplierAddress.mentionText;
    }

    const supplierEmail = findEntity('supplier_email');
    if (supplierEmail) {
      invoice.supplierEmail = supplierEmail.mentionText;
    }

    const supplierPhone = findEntity('supplier_phone');
    if (supplierPhone) {
      invoice.supplierPhone = supplierPhone.mentionText;
    }

    // Extract dates
    const invoiceDate = findEntity('invoice_date');
    if (invoiceDate?.normalizedValue?.dateValue) {
      const date = invoiceDate.normalizedValue.dateValue;
      invoice.invoiceDate = `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
    } else if (invoiceDate) {
      invoice.invoiceDate = invoiceDate.mentionText;
    }

    const dueDate = findEntity('due_date');
    if (dueDate?.normalizedValue?.dateValue) {
      const date = dueDate.normalizedValue.dateValue;
      invoice.dueDate = `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
    } else if (dueDate) {
      invoice.dueDate = dueDate.mentionText;
    }

    // Extract amounts
    const totalAmount = findEntity('total_amount') || findEntity('invoice_total');
    if (totalAmount?.normalizedValue?.moneyValue) {
      const money = totalAmount.normalizedValue.moneyValue;
      invoice.totalAmount = {
        amount: parseFloat(money.units || '0') + (money.nanos || 0) / 1e9,
        currency: money.currencyCode || 'USD',
      };
    }

    const netAmount = findEntity('net_amount') || findEntity('subtotal');
    if (netAmount?.normalizedValue?.moneyValue) {
      const money = netAmount.normalizedValue.moneyValue;
      invoice.netAmount = {
        amount: parseFloat(money.units || '0') + (money.nanos || 0) / 1e9,
        currency: money.currencyCode || 'USD',
      };
    }

    const taxAmount = findEntity('tax_amount') || findEntity('total_tax_amount');
    if (taxAmount?.normalizedValue?.moneyValue) {
      const money = taxAmount.normalizedValue.moneyValue;
      invoice.taxAmount = {
        amount: parseFloat(money.units || '0') + (money.nanos || 0) / 1e9,
        currency: money.currencyCode || 'USD',
      };
    }

    const taxRate = findEntity('tax_rate');
    if (taxRate) {
      const rateText = taxRate.mentionText.replace('%', '').trim();
      invoice.taxRate = parseFloat(rateText) || undefined;
    }

    // Extract line items from raw document entities (support nested properties) and fallback to parsing text
    invoice.lineItems = this.extractLineItemsFromRawEntities(document, entities);

    // Extract other fields
    const paymentTerms = findEntity('payment_terms');
    if (paymentTerms) {
      invoice.paymentTerms = paymentTerms.mentionText;
    }

    const purchaseOrder = findEntity('purchase_order');
    if (purchaseOrder) {
      invoice.purchaseOrder = purchaseOrder.mentionText;
    }

    const receiverName = findEntity('receiver_name') || findEntity('receiver');
    if (receiverName) {
      invoice.receiverName = receiverName.mentionText;
    }

    const receiverAddress = findEntity('receiver_address');
    if (receiverAddress) {
      invoice.receiverAddress = receiverAddress.mentionText;
    }

    return invoice;
  }

  /**
   * Get mention text from a raw Document AI entity
   */
  private getEntityMentionText(entity: any, document: any): string {
    if (typeof entity.mentionText === 'string') return entity.mentionText;
    if (entity.textAnchor?.textSegments && document.text) {
      return entity.textAnchor.textSegments
        .map((segment: any) => {
          const start = parseInt(segment.startIndex || '0', 10);
          const end = parseInt(segment.endIndex || '0', 10);
          return document.text.substring(start, end);
        })
        .join('');
    }
    return '';
  }

  /**
   * Extract line items: first from raw entity.properties (Document AI nested structure),
   * then fallback to parsing the single mentionText (e.g. "R600a Evap W11497963 480 3,37 1.617, 60")
   */
  private extractLineItemsFromRawEntities(document: any, entities: InvoiceEntity[]): InvoiceLineItem[] {
    const lineItems: InvoiceLineItem[] = [];
    const rawEntities = document.entities || [];

    for (const rawEntity of rawEntities) {
      const entityType = (rawEntity.type || '').toLowerCase();
      if (entityType !== 'line_item') continue;

      const mentionText = this.getEntityMentionText(rawEntity, document);

      // 1) Prefer nested properties (description, amount, quantity, unit_price, etc.)
      if (rawEntity.properties && Array.isArray(rawEntity.properties) && rawEntity.properties.length > 0) {
        const item = this.mapRawLineItemProperties(rawEntity.properties, document);
        if (item.rawText === undefined) item.rawText = mentionText;
        lineItems.push(item);
        continue;
      }

      // 2) Fallback: parse the single string into description, total, etc.
      const parsed = this.parseLineItemFromText(mentionText);
      if (parsed) lineItems.push(parsed);
    }

    return lineItems;
  }

  /**
   * Map Document AI line_item properties (nested entities) to InvoiceLineItem
   */
  private mapRawLineItemProperties(properties: any[], document: any): InvoiceLineItem {
    const item: InvoiceLineItem = {};
    const getText = (entity: any) => this.getEntityMentionText(entity, document);
    const getMoney = (entity: any) => {
      const mv = entity.normalizedValue?.moneyValue;
      if (!mv) return undefined;
      const amount = parseFloat(mv.units || '0') + (mv.nanos || 0) / 1e9;
      return { amount, currency: mv.currencyCode || 'USD' };
    };

    for (const prop of properties) {
      const type = (prop.type || '').toLowerCase().replace('line_item/', '');
      const text = getText(prop);
      if (type === 'description') item.description = text;
      else if (type === 'product_code') item.productCode = text;
      else if (type === 'quantity') item.quantity = parseFloat(text.replace(/,/g, '.')) || undefined;
      else if (type === 'unit') item.unit = text;
      else if (type === 'unit_price') item.unitPrice = getMoney(prop);
      else if (type === 'amount') item.lineAmount = getMoney(prop);
    }

    return item;
  }

  /**
   * Parse a single line_item string into structured fields.
   * Example: "R600a Evap W11497963 480 3,37 1.617, 60" -> quantity=480, unitPrice=3.37, total=1617.60
   */
  private parseLineItemFromText(text: string): InvoiceLineItem | null {
    if (!text || !text.trim()) return null;

    const normalized = normalizeLineItemText(text.trim());
    const parts = normalized.split(/\s+/).filter(Boolean);

    // Collect all standalone numbers left-to-right (skip digits inside words like W11497963)
    const numbers: number[] = [];
    for (let i = 0; i < parts.length; i++) {
      const token = parts[i];
      // European total in two parts: "1.617," + "60" -> 1617.60
      if (isEuropeanThousandsWithComma(token) && i + 1 < parts.length && isStandaloneNumberToken(parts[i + 1])) {
        const decimalPart = parts[i + 1];
        const merged = parseEuropeanNumber(token.replace(/\s/g, '') + decimalPart);
        if (!Number.isNaN(merged)) {
          numbers.push(merged);
          i++; // skip next token
        }
        continue;
      }
      if (isStandaloneNumberToken(token)) {
        const n = parseEuropeanNumber(token);
        if (!Number.isNaN(n)) numbers.push(n);
      }
    }

    // Last 3 numbers = quantity, unit price, total (or 2 numbers = quantity + total)
    const total = numbers.length >= 1 ? numbers[numbers.length - 1] : undefined;
    const unitPrice = numbers.length >= 2 ? numbers[numbers.length - 2] : undefined;
    const quantity = numbers.length >= 3 ? numbers[numbers.length - 3] : (numbers.length === 2 ? numbers[0] : undefined);

    // Description and product code: tokens before the first number
    const firstNumIndex = parts.findIndex((p) => isStandaloneNumberToken(p) || isEuropeanThousandsWithComma(p));
    const beforeNumbers = firstNumIndex >= 0 ? parts.slice(0, firstNumIndex) : parts;
    const productCode = beforeNumbers.length > 0 ? beforeNumbers[beforeNumbers.length - 1] : undefined;
    const descriptionParts = productCode && /[a-zA-Z]/.test(productCode) ? beforeNumbers.slice(0, -1) : beforeNumbers;
    const description = descriptionParts.length ? descriptionParts.join(' ').trim() : (beforeNumbers.join(' ').trim() || undefined);

    return {
      description: description || undefined,
      productCode: productCode,
      quantity,
      unitPrice: unitPrice !== undefined && !Number.isNaN(unitPrice) ? { amount: unitPrice, currency: 'USD' } : undefined,
      lineAmount: total !== undefined && !Number.isNaN(total) ? { amount: total, currency: 'USD' } : undefined,
      rawText: text,
    };
  }
}

/** Normalize commas/dots so European numbers parse (e.g. unify comma variants) */
function normalizeLineItemText(s: string): string {
  return s
    .replace(/\u00A0/g, ' ') // non-breaking space
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033\u2036]/g, '"');
}

/** Token that is thousands + comma at end, e.g. "1.617," or "3.000," */
function isEuropeanThousandsWithComma(token: string): boolean {
  const t = token.trim();
  return /^\d{1,3}(\.\d{3})*,\s*$/.test(t) || /^\d+,\s*$/.test(t);
}

/** True if the token is a standalone number (no letters), e.g. "480", "3,37", "60" — false for "W11497963" */
function isStandaloneNumberToken(token: string): boolean {
  const t = token.trim();
  if (!t.length) return false;
  if (/[a-zA-Z]/.test(t)) return false;
  return /^\d+([.,]\d+)*$/.test(t) || /^\d{1,3}(\.\d{3})*,\d*$/.test(t);
}

/**
 * Parse European-style number (e.g. 1.617,60 or 3,37)
 */
function parseEuropeanNumber(s: string): number {
  const t = String(s).trim().replace(/\s/g, '');
  if (!t.length) return NaN;
  // 1.617,60 (thousands . decimal ,)
  if (/^\d{1,3}(\.\d{3})*,\d+$/.test(t)) {
    return parseFloat(t.replace(/\./g, '').replace(',', '.'));
  }
  // 3,37 (decimal comma)
  if (/^[\d,]+$/.test(t)) return parseFloat(t.replace(',', '.'));
  // 480 or 3.37
  if (/^[\d.]+$/.test(t)) return parseFloat(t);
  return NaN;
}
