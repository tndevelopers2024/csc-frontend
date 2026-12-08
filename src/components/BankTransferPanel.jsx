import React, { useState } from 'react';
import {
  FiUploadCloud, FiCopy, FiCheck, FiDownload, FiArrowRight, FiAlertCircle
} from 'react-icons/fi';
import { BANK_ACCOUNTS, downloadBankDetailsPdf } from '../config/bankAccounts';

export default function BankTransferPanel({
  amount,
  onSubmit,
  isProcessing = false,
  confirmNote = 'Your invoice will be marked as paid once verified by our admin team.'
}) {
  const [selectedBankCurrency, setSelectedBankCurrency] = useState('USD');
  const [copiedField, setCopiedField] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState(null);

  const currentBank = BANK_ACCOUNTS[selectedBankCurrency] || BANK_ACCOUNTS.USD;

  const handleCopy = (text, fieldName) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleReceiptChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setReceiptFile(e.target.files[0]);
      setShowConfirm(false);
      setError(null);
    }
  };

  const handleConfirmSubmit = async () => {
    if (!receiptFile) {
      setError('Please attach your bank transfer proof / receipt.');
      return;
    }
    setError(null);
    try {
      await onSubmit({ bankCurrency: selectedBankCurrency, receiptFile });
    } catch (err) {
      setError(err?.message || 'Failed to submit transfer proof. Please try again.');
    }
  };

  return (
    <div>
      {error && (
        <div className="mb-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs flex items-center gap-2">
          <FiAlertCircle className="text-red-500 text-sm shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Currency Toggle */}
      <div className="flex bg-gray-100 p-1 rounded-lg mb-3">
        <button
          type="button"
          onClick={() => setSelectedBankCurrency('USD')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
            selectedBankCurrency === 'USD'
              ? 'bg-white text-emerald-700 shadow-xs'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          USD ($) • Wire / ACH
        </button>
        <button
          type="button"
          onClick={() => setSelectedBankCurrency('GBP')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
            selectedBankCurrency === 'GBP'
              ? 'bg-white text-emerald-700 shadow-xs'
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          GBP (£) • UK / Europe
        </button>
      </div>

      {/* Bank Details Card */}
      <div className="bg-gray-50 rounded-lg p-3.5 mb-3 border border-gray-200 space-y-2 text-xs">
        <div className="flex justify-between items-start gap-2">
          <span className="text-gray-500 text-[11px] shrink-0 font-medium">Beneficiary</span>
          <span className="font-bold text-gray-800 text-right text-[11px]">{currentBank.accountHolder}</span>
        </div>

        <div className="flex justify-between items-center gap-2">
          <span className="text-gray-500 text-[11px] shrink-0 font-medium">Bank Name</span>
          <span className="font-bold text-gray-800 text-right text-[11px]">{currentBank.bankName}</span>
        </div>

        <div className="flex justify-between items-center gap-2 border-t border-gray-200 pt-1.5">
          <span className="text-gray-500 text-[11px] shrink-0 font-medium">Account No.</span>
          <div className="flex items-center gap-1.5 font-mono font-bold text-gray-900">
            <span>{currentBank.accountNumber}</span>
            <button
              type="button"
              onClick={() => handleCopy(currentBank.accountNumber, 'accountNumber')}
              className="text-emerald-700 hover:text-emerald-900 p-0.5 rounded hover:bg-emerald-100 transition-colors"
              title="Copy Account Number"
            >
              {copiedField === 'accountNumber' ? <FiCheck className="text-emerald-600" /> : <FiCopy size={12} />}
            </button>
          </div>
        </div>

        {currentBank.wireRouting && (
          <div className="flex justify-between items-center gap-2">
            <span className="text-gray-500 text-[11px] shrink-0 font-medium">Wire Routing</span>
            <div className="flex items-center gap-1.5 font-mono font-bold text-gray-900">
              <span>{currentBank.wireRouting}</span>
              <button
                type="button"
                onClick={() => handleCopy(currentBank.wireRouting, 'wireRouting')}
                className="text-emerald-700 hover:text-emerald-900 p-0.5 rounded hover:bg-emerald-100 transition-colors"
                title="Copy Wire Routing"
              >
                {copiedField === 'wireRouting' ? <FiCheck className="text-emerald-600" /> : <FiCopy size={12} />}
              </button>
            </div>
          </div>
        )}

        {currentBank.achRouting && (
          <div className="flex justify-between items-center gap-2">
            <span className="text-gray-500 text-[11px] shrink-0 font-medium">ACH Routing</span>
            <div className="flex items-center gap-1.5 font-mono font-bold text-gray-900">
              <span>{currentBank.achRouting}</span>
              <button
                type="button"
                onClick={() => handleCopy(currentBank.achRouting, 'achRouting')}
                className="text-emerald-700 hover:text-emerald-900 p-0.5 rounded hover:bg-emerald-100 transition-colors"
                title="Copy ACH Routing"
              >
                {copiedField === 'achRouting' ? <FiCheck className="text-emerald-600" /> : <FiCopy size={12} />}
              </button>
            </div>
          </div>
        )}

        {currentBank.sortCode && (
          <div className="flex justify-between items-center gap-2">
            <span className="text-gray-500 text-[11px] shrink-0 font-medium">Sort Code</span>
            <div className="flex items-center gap-1.5 font-mono font-bold text-gray-900">
              <span>{currentBank.sortCode}</span>
              <button
                type="button"
                onClick={() => handleCopy(currentBank.sortCode, 'sortCode')}
                className="text-emerald-700 hover:text-emerald-900 p-0.5 rounded hover:bg-emerald-100 transition-colors"
                title="Copy Sort Code"
              >
                {copiedField === 'sortCode' ? <FiCheck className="text-emerald-600" /> : <FiCopy size={12} />}
              </button>
            </div>
          </div>
        )}

        {currentBank.iban && (
          <div className="flex justify-between items-center gap-2">
            <span className="text-gray-500 text-[11px] shrink-0 font-medium">IBAN</span>
            <div className="flex items-center gap-1 font-mono font-bold text-gray-900">
              <span className="text-[10px] truncate max-w-[160px]" title={currentBank.iban}>{currentBank.iban}</span>
              <button
                type="button"
                onClick={() => handleCopy(currentBank.iban, 'iban')}
                className="text-emerald-700 hover:text-emerald-900 p-0.5 rounded hover:bg-emerald-100 transition-colors"
                title="Copy IBAN"
              >
                {copiedField === 'iban' ? <FiCheck className="text-emerald-600" /> : <FiCopy size={12} />}
              </button>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center gap-2">
          <span className="text-gray-500 text-[11px] shrink-0 font-medium">SWIFT / BIC</span>
          <div className="flex items-center gap-1.5 font-mono font-bold text-gray-900">
            <span>{currentBank.swiftBic}</span>
            <button
              type="button"
              onClick={() => handleCopy(currentBank.swiftBic, 'swiftBic')}
              className="text-emerald-700 hover:text-emerald-900 p-0.5 rounded hover:bg-emerald-100 transition-colors"
              title="Copy SWIFT Code"
            >
              {copiedField === 'swiftBic' ? <FiCheck className="text-emerald-600" /> : <FiCopy size={12} />}
            </button>
          </div>
        </div>
      </div>

      {/* Download Bank Details PDF */}
      <button
        type="button"
        onClick={() => downloadBankDetailsPdf(currentBank.pdfUrl, currentBank.pdfName)}
        className="w-full mb-3 py-1.5 px-3 border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/60 rounded-lg text-xs font-bold text-emerald-800 transition-colors flex items-center justify-center gap-1.5"
      >
        <FiDownload size={13} className="text-emerald-700" /> Download {currentBank.currency} Bank Details PDF
      </button>

      {/* Required Transfer Receipt */}
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-3 mb-4 flex flex-col items-center justify-center text-center bg-gray-50 hover:bg-gray-100 transition-colors relative cursor-pointer">
        <input
          type="file"
          className="absolute inset-0 opacity-0 cursor-pointer"
          onChange={handleReceiptChange}
          accept=".pdf,.jpg,.jpeg,.png"
        />
        <FiUploadCloud size={20} className="text-gray-400 mb-1" />
        {receiptFile ? (
          <p className="text-xs font-bold text-emerald-700 truncate max-w-[260px]">{receiptFile.name}</p>
        ) : (
          <>
            <p className="text-[11px] font-bold text-gray-700">
              Attach Transfer Proof / Receipt <span className="text-red-500">*</span>
            </p>
            <p className="text-[10px] text-gray-400">Required • PDF, JPG, PNG (Max 10MB)</p>
          </>
        )}
      </div>

      {/* Action / Confirmation */}
      {!showConfirm ? (
        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          disabled={!receiptFile || isProcessing}
          className={`w-full font-bold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm ${
            receiptFile && !isProcessing
              ? 'bg-[#0f766e] hover:bg-[#115e59] text-white shadow-sm cursor-pointer'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          Proceed with Bank Transfer <FiArrowRight />
        </button>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 flex flex-col gap-2.5">
          <p className="text-xs font-bold text-emerald-900">Confirm Bank Transfer Submission?</p>
          <p className="text-[11px] text-emerald-800 leading-snug">
            Confirm that you have transferred <strong>${Number(amount || 0).toFixed(2)} USD</strong> and attached proof (<span className="font-semibold">{receiptFile?.name}</span>). {confirmNote}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleConfirmSubmit}
              disabled={isProcessing}
              className="flex-1 bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-50 text-white text-xs font-bold py-2.5 rounded-md shadow-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <FiCheck size={14} /> {isProcessing ? 'Submitting...' : 'Confirm & Submit'}
            </button>
            <button
              type="button"
              onClick={() => setShowConfirm(false)}
              disabled={isProcessing}
              className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 text-xs font-semibold py-2.5 rounded-md shadow-xs flex items-center justify-center transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
