import { Router } from 'express';
import { processInvoice } from '../controllers/invoice.controller';
import { upload, handleUploadError } from '../middleware/upload.middleware';

const router = Router();

/**
 * POST /api/invoices/process
 * Process an uploaded invoice file
 */
router.post(
  '/process',
  upload.single('invoice'),
  handleUploadError,
  processInvoice
);

export default router;
