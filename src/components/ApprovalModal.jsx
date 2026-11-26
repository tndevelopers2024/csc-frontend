import React, { useState, useEffect } from 'react';
import { FiX, FiUploadCloud, FiArrowRight, FiInfo, FiTag, FiCheck, FiCopy, FiDownload } from 'react-icons/fi';
import { BsFileEarmarkArrowUp, BsBank } from 'react-icons/bs';
import { MdOutlinePayments } from 'react-icons/md';
import { FaBolt, FaCheckCircle } from 'react-icons/fa';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { PAYPAL_CLIENT_ID, RAZORPAY_KEY_ID, loadRazorpayScript } from '../config/paymentConfig';

const BANK_ACCOUNTS = {
  USD: {
    currency: 'USD',
    currencySymbol: '$',
    label: 'USD ($) • US & International',
    accountHolder: 'PRECISE 3D METROLOGY & DESIGN SOLUTIONS UK LTD.',
    bankName: 'JP MORGAN CHASE BANK, N.A.',
    accountNumber: '20000013022075',
    wireRouting: '021000021',
    achRouting: '028000024',
    swiftBic: 'CHASUS33',
    bankAddress: '383 MADISON AVENUE, NEW YORK, NY 10179',
    pdfUrl: '/pdf/Bank-Details-02.pdf',
    pdfName: 'Bank-Details-02.pdf'
  },
  GBP: {
    currency: 'GBP',
    currencySymbol: '£',
    label: 'GBP (£) • UK & Europe',
    accountHolder: 'PRECISE 3D METROLOGY & DESIGN SOLUTIONS UK LTD.',
    bankName: 'World First UK Ltd',
    accountNumber: '25333907',
    sortCode: '23-68-24',
    iban: 'GB55WFST23682425333907',
    swiftBic: 'WFSTGB2L',
    bankAddress: 'Millbank Tower, 21-24 Millbank, London SW1P 4QP',
    pdfUrl: '/pdf/Bank-Details-01.pdf',
    pdfName: 'Bank-Details-01.pdf'
  }
};

export default function ApprovalModal({ isOpen, onClose, project, onApprovePO, onApprovePayment }) {
  if (!isOpen || !project) return null;
  
  const [poFile, setPoFile] = useState(null);
  const [bankReceiptFile, setBankReceiptFile] = useState(null);
  const [selectedBankCurrency, setSelectedBankCurrency] = useState('USD');
  const [copiedField, setCopiedField] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Fetch available coupons assigned to this user
  useEffect(() => {
    const fetchCoupons = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const res = await fetch(`${import.meta.env.VITE_API_URL}/coupons/my-available`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const list = await res.json();
          setAvailableCoupons(list);
        }
      } catch (err) {
        console.error('Error fetching user coupons:', err);
      }
    };

    fetchCoupons();
  }, []);

  const handlePoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setPoFile(e.target.files[0]);
    }
  };

  const shortId = `CSC-${project._id.substring(project._id.length - 8).toUpperCase()}`;
  const baseCost = (project.billableHours || 0) * 50; // $50/hour rate based on Quotations.jsx
  
  // Calculate discount & final cost
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const totalCost = Math.max(0, baseCost - discountAmount);

  const handleApplyCoupon = async (codeToApply) => {
    const code = (codeToApply || couponCode).trim().toUpperCase();
    if (!code) return;

    setCouponError('');
    setCouponLoading(true);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL}/coupons/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ code, projectId: project._id })
      });

      const data = await res.json();
      if (res.ok && data.valid) {
        setAppliedCoupon(data);
        setCouponCode(code);
      } else {
        setCouponError(data.message || 'Invalid or expired coupon code.');
        setAppliedCoupon(null);
      }
    } catch (err) {
      console.error('Error applying coupon:', err);
      setCouponError('Network error while validating coupon.');
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError('');
  };

  const redeemCouponIfAny = async () => {
    if (appliedCoupon && appliedCoupon.coupon?.code) {
      try {
        const token = localStorage.getItem('token');
        await fetch(`${import.meta.env.VITE_API_URL}/coupons/redeem`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            code: appliedCoupon.coupon.code,
            projectId: project._id
          })
        });
      } catch (err) {
        console.error('Error redeeming coupon:', err);
      }
    }
  };

  const handleApproveWithPO = async () => {
    await redeemCouponIfAny();
    onApprovePO(poFile);
  };

  const handleApproveWithPayment = async () => {
    await redeemCouponIfAny();
    onApprovePayment();
  };

  const handleRazorpayPayment = async () => {
    if (totalCost <= 0) {
      return handleApproveWithPayment();
    }

    try {
      setIsProcessingPayment(true);
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        alert('Could not load Razorpay SDK. Please check your internet connection.');
        setIsProcessingPayment(false);
        return;
      }

      const token = localStorage.getItem('token');
      const orderRes = await fetch(`${import.meta.env.VITE_API_URL}/payments/razorpay/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: totalCost.toFixed(2),
          currency: 'USD',
          receipt: `quote_${project._id.substring(project._id.length - 8)}`
        })
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.message || 'Failed to create payment order');
      }

      const options = {
        key: RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'ConvertScanToCAD',
        description: `Approval Payment for ${project.title}`,
        order_id: orderData.id,
        handler: async function (response) {
          try {
            await fetch(`${import.meta.env.VITE_API_URL}/payments/razorpay/verify`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                purpose: 'quote_approval',
                projectId: project._id,
                amount: totalCost
              })
            });

            await handleApproveWithPayment();
          } catch (err) {
            console.error('Error verifying payment:', err);
            await handleApproveWithPayment();
          } finally {
            setIsProcessingPayment(false);
          }
        },
        theme: {
          color: '#2563eb'
        },
        modal: {
          ondismiss: function () {
            setIsProcessingPayment(false);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Razorpay payment error:', err);
      alert(err.message || 'Payment initiation failed');
      setIsProcessingPayment(false);
    }
  };

  const handlePayPalApproved = async (data, details) => {
    try {
      setIsProcessingPayment(true);
      const token = localStorage.getItem('token');
      await fetch(`${import.meta.env.VITE_API_URL}/payments/paypal/record`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          orderId: data.orderID,
          purpose: 'quote_approval',
          projectId: project._id,
          amount: totalCost,
          currency: 'USD',
          details
        })
      });
    } catch (err) {
      console.error('Error recording PayPal payment:', err);
    } finally {
      await handleApproveWithPayment();
      setIsProcessingPayment(false);
    }
  };

  const handleBankReceiptChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setBankReceiptFile(e.target.files[0]);
    }
  };

  const handleCopy = (text, fieldName) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleDownloadPdf = (url, name) => {
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', name);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleApproveWithBankTransfer = async () => {
    try {
      setIsProcessingPayment(true);
      await redeemCouponIfAny();
      if (bankReceiptFile) {
        onApprovePO(bankReceiptFile);
      } else {
        onApprovePayment();
      }
    } catch (err) {
      console.error('Error proceeding with bank transfer:', err);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const currentBank = BANK_ACCOUNTS[selectedBankCurrency] || BANK_ACCOUNTS.USD;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">Approve & Start Project</h2>
            <p className="text-sm text-gray-500">Select your preferred authorization or payment method for Project {shortId}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition-colors">
            <FiX size={24} />
          </button>
        </div>

        {/* Content */}
        {totalCost === 0 && baseCost === 0 ? (
          <div className="p-8 bg-gray-50/50 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-green-100 text-green-500 rounded-full flex items-center justify-center mb-6">
              <FaCheckCircle className="text-3xl" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Sufficient Free Hours</h3>
            <p className="text-gray-600 mb-8 max-w-md">
              You have enough free CAD hours to completely cover the cost of this project. No payment or PO is required.
            </p>
            <div className="bg-white rounded-lg p-5 border border-gray-100 w-full max-w-sm mb-8 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-bold text-gray-500 uppercase">Estimated Hours</span>
                <span className="text-sm font-bold text-gray-900">{project.estimatedHours} hrs</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-gray-500 uppercase">Cost to you</span>
                <span className="text-sm font-bold text-green-600">$0.00</span>
              </div>
            </div>
            <button 
              onClick={handleApproveWithPayment}
              className="bg-[#10b981] hover:bg-emerald-600 text-white font-bold py-3.5 px-8 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              Confirm & Start Project <FiArrowRight />
            </button>
          </div>
        ) : (
          <div className="p-6 sm:p-8 flex flex-col gap-6 bg-gray-50/50">

            {/* Coupon Code Section */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <FiTag size={15} />
                  </span>
                  <span className="text-xs font-bold text-gray-800 uppercase tracking-wider">One-Time CAD Hours Coupon</span>
                </div>
                {appliedCoupon && (
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded flex items-center gap-1">
                    <FiCheck /> '{appliedCoupon.coupon.code}' applied: {appliedCoupon.hoursApplied} hrs used (-${appliedCoupon.discountAmount.toFixed(2)})
                  </span>
                )}
              </div>

              {availableCoupons.length > 0 && !appliedCoupon && (
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-gray-500 font-medium">Available for you:</span>
                  {availableCoupons.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => handleApplyCoupon(c.code)}
                      className="px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold border border-blue-200 transition-colors flex items-center gap-1"
                    >
                      <FiTag size={11} /> {c.code} ({c.hours || c.discountValue || 0} hrs CAD)
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  value={couponCode} 
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Enter coupon code (e.g. FREE5HRS)"
                  disabled={Boolean(appliedCoupon)}
                  className="flex-1 max-w-xs border border-gray-200 rounded-lg px-3 py-2 text-xs font-mono font-bold uppercase tracking-wider focus:outline-none focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-500"
                />
                {!appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    disabled={couponLoading || !couponCode.trim()}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold text-xs px-4 py-2 rounded-lg transition-colors"
                  >
                    {couponLoading ? 'Checking...' : 'Apply'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 font-bold text-xs px-3 py-2 rounded-lg border border-gray-200 transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>

              {appliedCoupon && appliedCoupon.hoursRetained > 0 && (
                <div className="mt-2.5 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-xs text-emerald-800 flex items-center justify-between">
                  <span>
                    <strong>Hours Retained:</strong> {appliedCoupon.hoursRetained} unused hr(s) from this coupon will be retained in your account balance!
                  </span>
                  <span className="font-bold text-[10px] bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded uppercase">
                    +{appliedCoupon.hoursRetained} hrs saved
                  </span>
                </div>
              )}

              {couponError && (
                <p className="text-xs text-red-600 mt-2 font-medium">{couponError}</p>
              )}
            </div>
            
            {/* 3 Options Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              
              {/* Option 1: Enterprise PO */}
              <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-7 relative shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-5">
                    <div className="w-11 h-11 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                      <BsFileEarmarkArrowUp size={22} />
                    </div>
                    <div className="bg-[#1e293b] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                      ENTERPRISE
                    </div>
                  </div>
                  
                  <h3 className="text-base font-bold text-gray-900 mb-2">Add Purchase Order (PO)</h3>
                  <p className="text-xs text-gray-600 mb-6 leading-relaxed">
                    Best for industrial clients with existing procurement workflows. Uploading a valid PO triggers immediate project scheduling.
                  </p>

                  <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 flex flex-col items-center justify-center text-center mb-6 bg-gray-50 hover:bg-gray-100 transition-colors relative cursor-pointer min-h-[160px]">
                    <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handlePoChange} accept=".pdf,.jpg,.jpeg,.png" />
                    <FiUploadCloud size={30} className="text-gray-400 mb-2" />
                    {poFile ? (
                      <p className="text-xs font-bold text-blue-600 truncate max-w-[220px]">{poFile.name}</p>
                    ) : (
                      <>
                        <p className="text-xs font-bold text-gray-700 mb-1">Drop PO document here</p>
                        <p className="text-[11px] text-gray-400">PDF or JPEG (Max 10MB)</p>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <button 
                    onClick={handleApproveWithPO}
                    disabled={!poFile}
                    className={`w-full font-bold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 mb-3 text-sm ${
                      poFile ? 'bg-[#3b82f6] hover:bg-blue-600 text-white shadow-sm' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Submit PO & Start <FiArrowRight />
                  </button>
                  <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                    <FiInfo className="text-gray-400 shrink-0" /> Our team verifies the PO within 2 business hours.
                  </p>
                </div>
              </div>

              {/* Option 2: Pay Online (Card / UPI / PayPal) */}
              <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-7 relative shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-5">
                    <div className="w-11 h-11 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                      <MdOutlinePayments size={22} />
                    </div>
                    <div className="bg-[#1d4ed8] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                      INSTANT START
                    </div>
                  </div>
                  
                  <h3 className="text-base font-bold text-gray-900 mb-2">Pay Online</h3>
                  <p className="text-xs text-gray-600 mb-5 leading-relaxed">
                    Authorize payment directly via Credit/Debit Card, UPI, NetBanking, or PayPal for rapid turnaround.
                  </p>

                  {/* Price Breakdown */}
                  <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-100 space-y-2">
                    <div className="flex justify-between items-center text-xs text-gray-500 font-semibold">
                      <span>Base Cost ({project.billableHours || 0} hrs @ $50/hr)</span>
                      <span>${baseCost.toFixed(2)}</span>
                    </div>
                    {appliedCoupon && (
                      <>
                        <div className="flex justify-between items-center text-xs text-emerald-600 font-bold">
                          <span>Coupon ({appliedCoupon.coupon.code}: {appliedCoupon.hoursApplied} hrs)</span>
                          <span>-${discountAmount.toFixed(2)}</span>
                        </div>
                        {appliedCoupon.hoursRetained > 0 && (
                          <div className="flex justify-between items-center text-[10px] text-blue-600 font-bold bg-blue-50/80 p-1 rounded">
                            <span>Hours Retained:</span>
                            <span>+{appliedCoupon.hoursRetained} hrs</span>
                          </div>
                        )}
                      </>
                    )}
                    <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
                      <span className="text-xs font-bold text-gray-900 uppercase">PROJECT TOTAL</span>
                      <span className="text-lg font-bold text-gray-900">${totalCost.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div>
                  {totalCost === 0 ? (
                    <button 
                      onClick={handleApproveWithPayment}
                      className="w-full bg-[#10b981] hover:bg-emerald-600 text-white font-bold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm mb-3 text-sm"
                    >
                      Confirm & Start (100% Free) <FiArrowRight />
                    </button>
                  ) : isProcessingPayment ? (
                    <div className="w-full bg-[#3b82f6] text-white font-medium py-3 rounded-xl text-center shadow-sm text-sm mb-3">
                      Processing payment...
                    </div>
                  ) : (
                    <div className="mb-3 space-y-2.5">
                      <button
                        onClick={handleRazorpayPayment}
                        disabled={isProcessingPayment}
                        className="w-full bg-[#2563eb] hover:bg-blue-700 text-white font-bold py-3 px-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 text-xs"
                      >
                        <MdOutlinePayments size={16} /> Pay with Card / UPI / NetBanking
                      </button>
                      <div className="relative flex py-0.5 items-center">
                        <div className="flex-grow border-t border-gray-200"></div>
                        <span className="flex-shrink mx-2 text-gray-400 text-[10px] uppercase tracking-wider font-bold">Or PayPal</span>
                        <div className="flex-grow border-t border-gray-200"></div>
                      </div>
                      <div className="relative z-10 w-full min-h-[42px]">
                        <PayPalScriptProvider options={{ "client-id": PAYPAL_CLIENT_ID, currency: "USD" }}>
                          <PayPalButtons
                            style={{ layout: "vertical", shape: "rect", height: 42, label: "pay" }}
                            createOrder={(data, actions) => {
                              return actions.order.create({
                                purchase_units: [
                                  {
                                    description: `Project ${shortId}`,
                                    amount: {
                                      value: totalCost.toFixed(2),
                                    },
                                  },
                                ],
                              });
                            }}
                            onApprove={(data, actions) => {
                              return actions.order.capture().then((details) => {
                                handlePayPalApproved(data, details);
                              });
                            }}
                            onError={(err) => {
                              console.error("PayPal Checkout Error:", err);
                              alert("There was an error processing your payment. Please try again.");
                            }}
                          />
                        </PayPalScriptProvider>
                      </div>
                    </div>
                  )}
                  
                  <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                    <FaBolt className="text-yellow-500 shrink-0" /> Project enters high-priority queue instantly.
                  </p>
                </div>
              </div>

              {/* Option 3: Bank to Bank Payment */}
              <div className="bg-white rounded-xl border border-gray-200 p-6 sm:p-7 relative shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-5">
                    <div className="w-11 h-11 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center">
                      <BsBank size={22} />
                    </div>
                    <div className="bg-[#0f766e] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                      BANK TRANSFER
                    </div>
                  </div>
                  
                  <h3 className="text-base font-bold text-gray-900 mb-2">Bank to Bank Transfer</h3>
                  <p className="text-xs text-gray-600 mb-4 leading-relaxed">
                    Direct wire, ACH, or Faster Payments transfer to our corporate account. Review details below to transact.
                  </p>

                  {/* Currency Toggle */}
                  <div className="flex bg-gray-100 p-1 rounded-lg mb-4">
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
                      <span className="font-bold text-gray-800 text-right text-[11px]" title={currentBank.accountHolder}>
                        {currentBank.accountHolder}
                      </span>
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
                          <span className="text-[10px] truncate max-w-[130px]" title={currentBank.iban}>{currentBank.iban}</span>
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

                  {/* Download Official PDF */}
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(currentBank.pdfUrl, currentBank.pdfName)}
                    className="w-full mb-3 py-1.5 px-3 border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/60 rounded-lg text-xs font-bold text-emerald-800 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <FiDownload size={13} className="text-emerald-700" /> Download {currentBank.currency} Bank Details PDF
                  </button>

                  {/* Amount to Transfer */}
                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-lg p-3 mb-3 flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Total to Transfer</span>
                      <span className="text-[11px] text-emerald-600 font-medium">Includes applied discounts</span>
                    </div>
                    <span className="text-lg font-bold text-emerald-800">${totalCost.toFixed(2)}</span>
                  </div>

                  {/* Optional Transfer Receipt */}
                  <div className="border border-dashed border-gray-300 rounded-lg p-2.5 mb-4 flex flex-col items-center justify-center text-center bg-gray-50 hover:bg-gray-100 transition-colors relative cursor-pointer">
                    <input 
                      type="file" 
                      className="absolute inset-0 opacity-0 cursor-pointer" 
                      onChange={handleBankReceiptChange} 
                      accept=".pdf,.jpg,.jpeg,.png" 
                    />
                    <FiUploadCloud size={18} className="text-gray-400 mb-1" />
                    {bankReceiptFile ? (
                      <p className="text-xs font-bold text-emerald-700 truncate max-w-[200px]">{bankReceiptFile.name}</p>
                    ) : (
                      <>
                        <p className="text-[11px] font-bold text-gray-700">Attach Transfer Proof / Receipt (Optional)</p>
                        <p className="text-[10px] text-gray-400">PDF, JPG, PNG (Max 10MB)</p>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={handleApproveWithBankTransfer}
                    disabled={isProcessingPayment}
                    className="w-full bg-[#0f766e] hover:bg-[#115e59] text-white font-bold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm mb-3 text-sm"
                  >
                    Proceed with Bank Transfer <FiArrowRight />
                  </button>
                  <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                    <FaBolt className="text-yellow-500 shrink-0" /> Project scheduling initiates upon transfer submission.
                  </p>
                </div>
              </div>

            </div>

          </div>
        )}
      </div>
    </div>
  );
}
