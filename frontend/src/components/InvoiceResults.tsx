import { ProcessedInvoice } from '../types/invoice.types';

interface InvoiceResultsProps {
  invoice: ProcessedInvoice;
}

export function InvoiceResults({ invoice }: InvoiceResultsProps) {
  const formatCurrency = (amount: number, currency: string = 'USD'): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  const formatConfidence = (confidence: number): string => {
    return `${Math.round(confidence * 100)}%`;
  };

  const downloadJSON = () => {
    // Exclude raw API payload so the file stays small (raw is 30+ MB)
    const { rawApiResponse: _rawApi, rawResponse: _rawResp, ...rest } = invoice;
    const dataStr = JSON.stringify(rest, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-${invoice.invoiceNumber || 'data'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadRawApiJson = () => {
    const raw = invoice.rawApiResponse ?? {};
    const dataStr = JSON.stringify(raw, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-raw-api-${invoice.invoiceNumber || 'data'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-gray-800">Extracted Invoice Data</h2>
        <div className="flex gap-2">
          <button
            onClick={downloadJSON}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Download JSON
          </button>
          {invoice.rawApiResponse && (
            <button
              onClick={downloadRawApiJson}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Download raw API JSON
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
        {/* Basic Information */}
        <section>
          <h3 className="text-xl font-semibold text-gray-700 mb-4 border-b pb-2">
            Basic Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {invoice.invoiceNumber && (
              <div>
                <label className="text-sm font-medium text-gray-500">Invoice Number</label>
                <p className="text-lg text-gray-900">{invoice.invoiceNumber}</p>
              </div>
            )}
            {invoice.invoiceDate && (
              <div>
                <label className="text-sm font-medium text-gray-500">Invoice Date</label>
                <p className="text-lg text-gray-900">{invoice.invoiceDate}</p>
              </div>
            )}
            {invoice.dueDate && (
              <div>
                <label className="text-sm font-medium text-gray-500">Due Date</label>
                <p className="text-lg text-gray-900">{invoice.dueDate}</p>
              </div>
            )}
            {invoice.purchaseOrder && (
              <div>
                <label className="text-sm font-medium text-gray-500">Purchase Order</label>
                <p className="text-lg text-gray-900">{invoice.purchaseOrder}</p>
              </div>
            )}
          </div>
        </section>

        {/* Supplier Information */}
        {(invoice.supplierName ||
          invoice.supplierAddress ||
          invoice.supplierEmail ||
          invoice.supplierPhone) && (
          <section>
            <h3 className="text-xl font-semibold text-gray-700 mb-4 border-b pb-2">
              Supplier Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {invoice.supplierName && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Name</label>
                  <p className="text-lg text-gray-900">{invoice.supplierName}</p>
                </div>
              )}
              {invoice.supplierAddress && (
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-gray-500">Address</label>
                  <p className="text-lg text-gray-900">{invoice.supplierAddress}</p>
                </div>
              )}
              {invoice.supplierEmail && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Email</label>
                  <p className="text-lg text-gray-900">{invoice.supplierEmail}</p>
                </div>
              )}
              {invoice.supplierPhone && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Phone</label>
                  <p className="text-lg text-gray-900">{invoice.supplierPhone}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Receiver Information */}
        {(invoice.receiverName || invoice.receiverAddress) && (
          <section>
            <h3 className="text-xl font-semibold text-gray-700 mb-4 border-b pb-2">
              Receiver Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {invoice.receiverName && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Name</label>
                  <p className="text-lg text-gray-900">{invoice.receiverName}</p>
                </div>
              )}
              {invoice.receiverAddress && (
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-gray-500">Address</label>
                  <p className="text-lg text-gray-900">{invoice.receiverAddress}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Financial Information */}
        {(invoice.netAmount ||
          invoice.taxAmount ||
          invoice.taxRate ||
          invoice.totalAmount) && (
          <section>
            <h3 className="text-xl font-semibold text-gray-700 mb-4 border-b pb-2">
              Financial Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {invoice.netAmount && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Net Amount</label>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(
                      invoice.netAmount.amount,
                      invoice.netAmount.currency
                    )}
                  </p>
                </div>
              )}
              {invoice.taxAmount && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Tax Amount</label>
                  <p className="text-lg text-gray-900">
                    {formatCurrency(
                      invoice.taxAmount.amount,
                      invoice.taxAmount.currency
                    )}
                  </p>
                </div>
              )}
              {invoice.taxRate !== undefined && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Tax Rate</label>
                  <p className="text-lg text-gray-900">{invoice.taxRate}%</p>
                </div>
              )}
              {invoice.totalAmount && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Total Amount</label>
                  <p className="text-2xl font-bold text-blue-600">
                    {formatCurrency(
                      invoice.totalAmount.amount,
                      invoice.totalAmount.currency
                    )}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Payment Terms */}
        {invoice.paymentTerms && (
          <section>
            <h3 className="text-xl font-semibold text-gray-700 mb-4 border-b pb-2">
              Payment Terms
            </h3>
            <p className="text-lg text-gray-900">{invoice.paymentTerms}</p>
          </section>
        )}

        {/* Line Items */}
        {invoice.lineItems && invoice.lineItems.length > 0 && (
          <section>
            <h3 className="text-xl font-semibold text-gray-700 mb-4 border-b pb-2">
              Line Items ({invoice.lineItems.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product code</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Qty</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Unit price</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {invoice.lineItems.map((line, index) => (
                    <tr key={index}>
                      <td className="px-4 py-3 text-sm text-gray-900">{line.description ?? line.rawText ?? '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{line.productCode ?? '—'}</td>
                      <td className="px-4 py-3 text-sm text-right text-gray-500">{line.quantity ?? '—'}</td>
                      <td className="px-4 py-3 text-sm text-right text-gray-500">
                        {line.unitPrice ? formatCurrency(line.unitPrice.amount, line.unitPrice.currency) : '—'}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">
                        {line.lineAmount ? formatCurrency(line.lineAmount.amount, line.lineAmount.currency) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* All Entities */}
        {invoice.entities && invoice.entities.length > 0 && (
          <section>
            <h3 className="text-xl font-semibold text-gray-700 mb-4 border-b pb-2">
              All Detected Entities ({invoice.entities.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Value
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Confidence
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {invoice.entities.map((entity, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {entity.type}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {entity.mentionText}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <span
                          className={`px-2 py-1 rounded ${
                            entity.confidence > 0.8
                              ? 'bg-green-100 text-green-800'
                              : entity.confidence > 0.5
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {formatConfidence(entity.confidence)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
