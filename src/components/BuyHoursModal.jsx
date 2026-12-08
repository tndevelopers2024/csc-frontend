import React, { useState } from 'react';
import {
  FiX, FiMinus, FiPlus, FiCheckCircle, FiAlertCircle,
  FiUploadCloud, FiCopy, FiCheck, FiDownload, FiArrowLeft, FiArrowRight
} from 'react-icons/fi';
import { BsBank } from 'react-icons/bs';
import { BANK_ACCOUNTS, downloadBankDetailsPdf } from '../config/bankAccounts';

export default function BuyHoursModal({ isOpen, onClose }) {
  const [step, setStep] = useState(1);
  const [hours, setHours] = useState(1);
  const [selectedBankCurrency, setSelectedBankCurrency] = useState('USD');
  const [copiedField, setCopiedField] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const pricePerHour = 50;

  if (!isOpen) return null;

  const handleNext = () => {
    setError(null);
    setSuccessMessage(null);
    setShowConfirm(false);
    setStep(2);
  };

  const handleBack = () => {
    setError(null);
    setShowConfirm(false);
    setStep(1);
  };

  const handleClose = () => {
    setStep(1);
    setHours(1);
    setSelectedBankCurrency('USD');
    setCopiedField(null);
    setReceiptFile(null);
    setShowConfirm(false);
    setIsProcessing(false);
    setError(null);
    setSuccessMessage(null);
    onClose();
  };

  const totalAmount = hours * pricePerHour;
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

  const handleSubmitBankTransfer = async () => {
    if (!receiptFile) {
      setError('Please attach your bank transfer proof / receipt.');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('hours', String(hours));
      formData.append('bankCurrency', selectedBankCurrency);
      formData.append('receiptFile', receiptFile);

      const res = await fetch(`${import.meta.env.VITE_API_URL}/payments/bank-transfer/buy-hours`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const resData = await res.json();
      if (res.ok && resData.success) {
        setShowConfirm(false);
        setSuccessMessage(
          `Transfer proof submitted! ${hours} CAD Hour${hours > 1 ? 's' : ''} will be credited once verified by our admin team.`
        );
        setTimeout(() => {
          handleClose();
        }, 2500);
      } else {
        setError(resData.message || 'Failed to submit bank transfer proof. Please try again.');
      }
    } catch (err) {
      console.error('Bank transfer submission error:', err);
      setError('Network error while submitting transfer proof. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className={`bg-white rounded-xl shadow-xl w-full ${step === 2 ? 'max-w-lg' : 'max-w-md'} max-h-[90vh] overflow-y-auto relative my-auto transition-all`}>
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors z-10"
        >
          <FiX className="text-xl" />
        </button>

        <div className="p-6 sm:p-8">
          {/* Progress Steps */}
          <div className="flex items-center justify-center mb-8 relative px-4">
            <div className="absolute top-1/2 left-12 right-12 h-0.5 bg-gray-100 -z-10 -translate-y-1/2"></div>
            <div className="flex justify-between w-full relative z-10">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold mb-2 transition-colors ${
                  step === 1 ? 'bg-[#3b82f6] text-white' : 'bg-[#e5f0ff] text-[#3b82f6]'
                }`}>
                  1
                </div>
                <span className="text-xs font-bold text-gray-900">Select Hours</span>
              </div>
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold mb-2 transition-colors ${
                  step === 2 ? 'bg-[#3b82f6] text-white' : 'bg-white border border-gray-200 text-[#3b82f6]'
                }`}>
                  2
                </div>
                <span className="text-xs font-bold text-gray-900">Bank Transfer</span>
              </div>
            </div>
          </div>

          {step === 1 ? (
            <div className="flex flex-col items-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Add credit hours</h2>
              <p className="text-sm text-gray-500 mb-8">Rate for: Global (USD)</p>

              <div className="flex items-center gap-4 mb-8">
                <button
                  onClick={() => setHours(Math.max(1, hours - 1))}
                  className="w-12 h-12 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-blue-500 rounded-lg transition-colors text-xl font-bold border border-gray-100"
                >
                  <FiMinus />
                </button>
                <div className="w-20 h-20 bg-[#3b82f6] text-white text-4xl font-bold rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
                  {hours}
                </div>
                <button
                  onClick={() => setHours(hours + 1)}
                  className="w-12 h-12 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-blue-500 rounded-lg transition-colors text-xl font-bold border border-gray-100"
                >
                  <FiPlus />
                </button>
              </div>

              <div className="w-full bg-[#f8fafc] rounded-xl p-6 flex flex-col items-center mb-8 border border-gray-50">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Total Price</span>
                <div className="flex items-start">
                  <span className="text-lg font-bold text-gray-900 mt-1 mr-1">$</span>
                  <span className="text-5xl font-bold text-gray-900">{totalAmount}</span>
                </div>
                <span className="text-xs font-medium text-gray-400 mt-2">(USD)</span>
              </div>

              <button
                onClick={handleNext}
                className="w-full bg-[#3b82f6] hover:bg-blue-600 text-white font-bold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                Continue <span>→</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center shrink-0">
                    <BsBank size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 leading-tight">Bank to Bank Transfer</h2>
                    <p className="text-[11px] text-gray-500">
                      Transfer <strong className="text-gray-900">${totalAmount}.00 USD</strong> for {hours} CAD Hour{hours > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                {!successMessage && (
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={isProcessing}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    <FiArrowLeft size={13} /> Back
                  </button>
                )}
              </div>

              {error && (
                <div className="my-3 bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-lg text-xs flex items-center gap-2">
                  <FiAlertCircle className="text-red-500 text-base shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {successMessage ? (
                <div className="my-4 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-5 rounded-xl text-xs flex flex-col items-center text-center gap-2">
                  <FiCheckCircle className="text-emerald-600 text-3xl" />
                  <p className="font-bold text-sm text-emerald-900">Request Submitted</p>
                  <p>{successMessage}</p>
                </div>
              ) : (
                <div className="mt-3">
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

                  {/* Bank Details Table */}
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
                        Confirm that you have transferred <strong>${totalAmount}.00 USD</strong> for <strong>{hours} CAD Hour{hours > 1 ? 's' : ''}</strong> and attached proof (<span className="font-semibold">{receiptFile?.name}</span>). Hours will be credited after admin verification.
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleSubmitBankTransfer}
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

                  <p className="text-[10px] text-gray-400 mt-3 text-center">
                    CAD hours are added to your balance once our admin verifies your transfer proof.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
