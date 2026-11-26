import React, { useState } from 'react';
import { FiX, FiMinus, FiPlus, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { BsCreditCard, BsPaypal } from 'react-icons/bs';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { RAZORPAY_KEY_ID, PAYPAL_CLIENT_ID, loadRazorpayScript } from '../config/paymentConfig';

export default function BuyHoursModal({ isOpen, onClose, user }) {
  const [step, setStep] = useState(1);
  const [hours, setHours] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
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
    setPaymentMethod('razorpay');
    setIsProcessing(false);
    setError(null);
    setSuccessMessage(null);
    onClose();
  };

  const totalAmount = hours * pricePerHour;

  const handleRazorpayPayment = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        setError('Failed to load Razorpay SDK. Please check your internet connection.');
        setIsProcessing(false);
        return;
      }

      const token = localStorage.getItem('token');

      // 1. Create order on backend
      const res = await fetch(`${import.meta.env.VITE_API_URL}/payments/razorpay/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: totalAmount,
          currency: 'USD',
          receipt: `hours_${hours}_${Date.now()}`
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to create payment order');
      }

      const orderData = await res.json();

      // 2. Open Razorpay Checkout modal
      const options = {
        key: RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'ConvertScanToCAD',
        description: `Purchase of ${hours} CAD Hour${hours > 1 ? 's' : ''}`,
        image: '/images/logo.png',
        order_id: orderData.id,
        handler: async (response) => {
          try {
            // 3. Verify Payment on backend
            const verifyRes = await fetch(`${import.meta.env.VITE_API_URL}/payments/razorpay/verify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                purpose: 'buy_hours',
                hours,
                amount: totalAmount,
                currency: 'USD'
              })
            });

            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              setSuccessMessage(`Payment successful! Added ${hours} CAD Hour${hours > 1 ? 's' : ''} to your balance.`);
              setTimeout(() => {
                handleClose();
              }, 1800);
            } else {
              setError(verifyData.message || 'Payment verification failed');
            }
          } catch (vErr) {
            console.error('Verification error:', vErr);
            setError('Payment verification failed. Please contact support.');
          } finally {
            setIsProcessing(false);
          }
        },
        prefill: {
          name: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '',
          email: user?.email || '',
          contact: user?.mobile || ''
        },
        theme: {
          color: '#3b82f6'
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        setError(resp.error?.description || 'Payment failed');
        setIsProcessing(false);
      });
      rzp.open();
    } catch (err) {
      console.error('Razorpay checkout error:', err);
      setError(err.message || 'Failed to initialize payment');
      setIsProcessing(false);
    }
  };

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
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden relative">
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

              {/* Payment Gateway Toggle */}
              <div className="flex gap-3 mb-6">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('razorpay')}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 border rounded-lg font-semibold text-xs sm:text-sm transition-all cursor-pointer ${
                    paymentMethod === 'razorpay' 
                      ? 'border-blue-500 bg-blue-50/50 text-blue-700 shadow-sm ring-1 ring-blue-500/30' 
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <BsCreditCard className="text-base text-blue-600" />
                  <span>Razorpay / Cards / UPI</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('paypal')}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 border rounded-lg font-semibold text-xs sm:text-sm transition-all cursor-pointer ${
                    paymentMethod === 'paypal' 
                      ? 'border-blue-500 bg-blue-50/50 text-blue-700 shadow-sm ring-1 ring-blue-500/30' 
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <BsPaypal className="text-base text-[#003087]" />
                  <span>PayPal</span>
                </button>
              </div>

              {paymentMethod === 'razorpay' ? (
                <div className="space-y-4">
                  <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-4 text-xs text-gray-600 space-y-2">
                    <p className="font-semibold text-gray-800">Supported Payment Modes:</p>
                    <ul className="list-disc list-inside space-y-1 text-gray-600">
                      <li>Credit & Debit Cards (Visa, Mastercard, RuPay, Amex)</li>
                      <li>UPI & QR (Google Pay, PhonePe, Paytm, etc.)</li>
                      <li>Net Banking (All major banks)</li>
                      <li>International Cards accepted</li>
                    </ul>
                  </div>

                  <button
                    onClick={handleRazorpayPayment}
                    disabled={isProcessing}
                    className="w-full bg-[#3b82f6] hover:bg-blue-600 text-white font-bold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {isProcessing ? 'Opening Razorpay...' : `Pay $${totalAmount}.00 with Razorpay`}
                  </button>
                  <p className="text-[10px] text-gray-400 text-center">Secured with 256-bit encryption via Razorpay</p>
                </div>
              ) : (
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
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
