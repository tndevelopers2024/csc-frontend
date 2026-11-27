import React, { useState } from 'react';
import { FiX, FiMinus, FiPlus, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { BsPaypal } from 'react-icons/bs';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { PAYPAL_CLIENT_ID } from '../config/paymentConfig';

export default function BuyHoursModal({ isOpen, onClose, user }) {
  const [step, setStep] = useState(1);
  const [hours, setHours] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const pricePerHour = 50;

  if (!isOpen) return null;

  const handleNext = () => {
    setError(null);
    setSuccessMessage(null);
    setStep(2);
  };

  const handleClose = () => {
    setStep(1);
    setHours(1);
    setIsProcessing(false);
    setError(null);
    setSuccessMessage(null);
    onClose();
  };

  const totalAmount = hours * pricePerHour;

  const handlePayPalApprove = async (data, actions) => {
    setIsProcessing(true);
    setError(null);
    try {
      const details = await actions.order.capture();
      const token = localStorage.getItem('token');

      const res = await fetch(`${import.meta.env.VITE_API_URL}/payments/paypal/record`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          orderId: details.id,
          purpose: 'buy_hours',
          hours,
          amount: totalAmount,
          currency: 'USD',
          details
        })
      });

      const resData = await res.json();
      if (res.ok && resData.success) {
        setSuccessMessage(`Payment successful! Added ${hours} CAD Hour${hours > 1 ? 's' : ''} to your balance.`);
        setTimeout(() => {
          handleClose();
        }, 1800);
      } else {
        setError(resData.message || 'Failed to credit hours. Please contact support.');
      }
    } catch (err) {
      console.error('PayPal error:', err);
      setError('PayPal transaction failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto relative my-auto">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <FiX className="text-xl" />
        </button>

        <div className="p-8">
          {/* Progress Steps */}
          <div className="flex items-center justify-center mb-10 relative px-4">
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
                <span className="text-xs font-bold text-gray-900">Payment</span>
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
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Secure Payment</h2>
              <p className="text-xs text-gray-500 mb-6">Total Amount: <strong className="text-gray-900">${totalAmount}.00 USD</strong> for {hours} CAD Hour{hours > 1 ? 's' : ''}</p>

              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-lg text-xs flex items-center gap-2">
                  <FiAlertCircle className="text-red-500 text-base shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {successMessage && (
                <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3.5 py-2.5 rounded-lg text-xs flex items-center gap-2">
                  <FiCheckCircle className="text-green-500 text-base shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              <div className="min-h-[160px] flex flex-col items-center justify-center bg-gray-50 rounded-xl p-4 border border-gray-100">
                <PayPalScriptProvider options={{ "client-id": PAYPAL_CLIENT_ID, currency: "USD" }}>
                  <div className="w-full">
                    <PayPalButtons 
                      style={{ layout: "vertical", shape: "rect", height: 42 }} 
                      createOrder={(data, actions) => {
                        return actions.order.create({
                          purchase_units: [
                            {
                              description: `Purchase of ${hours} CAD Hour(s)`,
                              amount: {
                                value: totalAmount.toString(),
                              },
                            },
                          ],
                        });
                      }}
                      onApprove={handlePayPalApprove}
                      onError={(err) => {
                        console.error("PayPal Checkout Error:", err);
                        setError("PayPal checkout error. Please try again.");
                      }}
                    />
                  </div>
                </PayPalScriptProvider>
                <p className="text-[10px] text-gray-400 mt-2 text-center">Secure payment processed via PayPal</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
