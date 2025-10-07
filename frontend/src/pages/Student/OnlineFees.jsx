import React, { useState, useEffect } from 'react';
import { API_ENDPOINTS, api } from '../../utils/api.js';

const OnlineFees = ({ user }) => {
  const [view, setView] = useState('main'); // 'main', 'pay', 'history'
  const [paymentData, setPaymentData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [newPaymentAmount, setNewPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Online');
  const [processingPayment, setProcessingPayment] = useState(false);

  // Fetch payment data on component mount
  useEffect(() => {
    fetchPaymentHistory();
  }, []);

  const fetchPaymentHistory = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      const result = await api.get(API_ENDPOINTS.PAYMENT.HISTORY);
      if (result.success) {
        setPaymentData(result.data);
      } else {
        setError(result.message);
      }
    } catch (error) {
      console.error('Error fetching payment history:', error);
      setError('Failed to load payment data');
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = async (e) => {
    e.preventDefault();
    if (!newPaymentAmount || parseFloat(newPaymentAmount) <= 0) {
      setError('Please enter a valid payment amount');
      return;
    }

    try {
      setProcessingPayment(true);
      setError('');
      const token = localStorage.getItem('authToken');
      
      const result = await api.post(API_ENDPOINTS.PAYMENT.PROCESS, {
        amount: parseFloat(newPaymentAmount),
        paymentMethod: paymentMethod,
        transactionId: `TXN-${Date.now()}`
      });
      
      if (result.success) {
        // Generate and download PDF receipt
        await downloadReceipt(result.data.receipt);
        
        // Reset form and refresh data
        setNewPaymentAmount('');
        setView('main');
        fetchPaymentHistory();
        alert('Payment successful! Receipt has been downloaded.');
      } else {
        setError(result.message);
      }
    } catch (error) {
      console.error('Payment error:', error);
      setError('Payment processing failed. Please try again.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const downloadReceipt = async (receiptData) => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(API_ENDPOINTS.PAYMENT.RECEIPT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(receiptData)
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `receipt-${receiptData.receiptNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Receipt download error:', error);
    }
  };

  const renderOnlineFeesContent = () => {
    if (loading) {
      return (
        <div className="text-center p-6">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading payment information...</p>
        </div>
      );
    }

    if (error && !paymentData) {
      return (
        <div className="text-center p-6">
          <p className="text-red-500">{error}</p>
          <button 
            onClick={fetchPaymentHistory}
            className="mt-2 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm"
          >
            Retry
          </button>
        </div>
      );
    }

    const pendingAmount = paymentData?.fees?.pendingAmount || 0;
    const isPaid = pendingAmount <= 0;

    switch (view) {
      case 'main':
        return (
          <div className="text-center">
            {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
            
            {isPaid ? (
              <div>
                <h3 className="text-xl lg:text-2xl font-medium text-green-600">All Fees Paid!</h3>
                <p className="text-sm lg:text-base text-gray-500 mt-2">Your fees have been successfully paid.</p>
                <div className="mt-4 p-4 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-700">
                    Total Fees: ₹{paymentData?.fees?.totalFees?.toLocaleString()}<br/>
                    Amount Paid: ₹{paymentData?.fees?.paidAmount?.toLocaleString()}
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <h3 className="text-xl lg:text-2xl font-medium text-red-600">
                  Pending Fees: ₹{pendingAmount.toLocaleString()}
                </h3>
                <p className="text-sm lg:text-base text-gray-500 mt-2">Please pay your outstanding fees.</p>
                
                <div className="mt-4 p-4 bg-gray-50 rounded-lg text-left">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-gray-600">Total Fees:</span>
                    <span className="font-medium">₹{paymentData?.fees?.totalFees?.toLocaleString()}</span>
                    
                    <span className="text-gray-600">Amount Paid:</span>
                    <span className="font-medium text-green-600">₹{paymentData?.fees?.paidAmount?.toLocaleString()}</span>
                    
                    <span className="text-gray-600">Scholarship:</span>
                    <span className="font-medium text-blue-600">{paymentData?.fees?.scholarship || 0}%</span>
                  </div>
                </div>
                
                <button 
                  onClick={() => setView('pay')} 
                  className="mt-4 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors text-sm lg:text-base"
                >
                  Pay Now
                </button>
              </div>
            )}
            
            <button 
              onClick={() => setView('history')} 
              className="mt-4 ml-2 py-2 px-4 rounded-md text-gray-700 bg-gray-200 hover:bg-gray-300 transition-colors text-sm lg:text-base"
            >
              Payment History
            </button>
          </div>
        );
      case 'pay':
        const maxAmount = paymentData?.fees?.pendingAmount || 0;
        return (
          <div>
            <button onClick={() => setView('main')} className="mb-4 text-blue-600 hover:underline flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <h3 className="text-xl lg:text-2xl font-medium text-gray-800 mb-4">Pay Fees</h3>
            
            {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">{error}</div>}
            
            <div className="mb-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-700">
                <strong>Pending Amount: ₹{maxAmount.toLocaleString()}</strong>
              </p>
            </div>
            
            <form onSubmit={handlePayNow} className="flex flex-col space-y-4">
              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700">Amount to Pay</label>
                <input 
                  type="number" 
                  id="amount" 
                  value={newPaymentAmount}
                  onChange={(e) => setNewPaymentAmount(e.target.value)}
                  max={maxAmount}
                  min="1"
                  step="0.01"
                  placeholder={`Enter amount (max: ₹${maxAmount.toLocaleString()})`}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm lg:text-base"
                  required
                  disabled={processingPayment}
                />
              </div>
              
              <div>
                <label htmlFor="paymentMethod" className="block text-sm font-medium text-gray-700">Payment Method</label>
                <select 
                  id="paymentMethod" 
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm lg:text-base"
                  disabled={processingPayment}
                >
                  <option value="Online">Online</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Net Banking">Net Banking</option>
                </select>
              </div>
              
              <button 
                type="submit" 
                disabled={processingPayment || !newPaymentAmount}
                className="w-full py-2 px-4 rounded-md text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors text-sm lg:text-base flex items-center justify-center"
              >
                {processingPayment ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Processing...
                  </>
                ) : (
                  'Confirm Payment'
                )}
              </button>
            </form>
          </div>
        );
      case 'history':
        const payments = paymentData?.payments || [];
        return (
          <div>
            <button onClick={() => setView('main')} className="mb-4 text-blue-600 hover:underline flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <h3 className="text-xl lg:text-2xl font-medium text-gray-800 mb-4">Payment History</h3>
            
            {/* Payment Statistics */}
            {paymentData?.statistics && (
              <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-blue-600">{paymentData.statistics.totalPayments}</div>
                  <div className="text-sm text-gray-600">Total Payments</div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-green-600">₹{paymentData.statistics.totalPaidFromRecords.toLocaleString()}</div>
                  <div className="text-sm text-gray-600">Total Amount Paid</div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-purple-600">₹{paymentData.statistics.averagePayment.toFixed(0)}</div>
                  <div className="text-sm text-gray-600">Average Payment</div>
                </div>
              </div>
            )}
            
            {/* Mobile Card View */}
            <div className="lg:hidden space-y-4">
              {payments.length === 0 && (
                <div className="text-center text-gray-500 py-8">
                  <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p>No payment history found.</p>
                  <p className="text-sm mt-1">Your payment history will appear here once you make payments.</p>
                </div>
              )}
              {payments.map((payment) => (
                <div key={payment.id} className="bg-gray-50 rounded-lg p-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Receipt Number:</span>
                      <span className="text-gray-600">{payment.receiptNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Date:</span>
                      <span className="text-gray-600">{new Date(payment.paymentDate).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Amount:</span>
                      <span className="text-gray-600">₹{parseFloat(payment.amount).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Method:</span>
                      <span className="text-gray-600">{payment.paymentMethod}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Status:</span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        payment.paymentStatus === 'Completed' ? 'bg-green-100 text-green-800' :
                        payment.paymentStatus === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {payment.paymentStatus}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-800">Receipt:</span>
                      <button 
                        onClick={() => downloadReceipt({
                          receiptNumber: payment.receiptNumber,
                          studentId: paymentData.student.id,
                          studentName: paymentData.student.name,
                          department: paymentData.student.department,
                          amount: payment.amount,
                          paymentMethod: payment.paymentMethod,
                          transactionId: payment.transactionId,
                          date: new Date(payment.paymentDate).toLocaleDateString('en-IN'),
                          time: new Date(payment.paymentDate).toLocaleTimeString('en-IN'),
                          totalFees: paymentData.fees.totalFees,
                          paidAmount: paymentData.fees.paidAmount,
                          pendingAmount: paymentData.fees.pendingAmount
                        })}
                        className="text-blue-600 hover:underline"
                      >
                        Download
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              {payments.length === 0 ? (
                <div className="text-center text-gray-500 py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Payment History</h3>
                  <p className="text-gray-600">Your payment history will appear here once you make payments.</p>
                </div>
              ) : (
                <table className="min-w-full text-left">
                  <thead>
                    <tr className="bg-gray-100 text-gray-600 uppercase text-sm leading-normal">
                      <th className="py-3 px-6">Receipt No.</th>
                      <th className="py-3 px-6">Date</th>
                      <th className="py-3 px-6">Amount</th>
                      <th className="py-3 px-6">Method</th>
                      <th className="py-3 px-6">Type</th>
                      <th className="py-3 px-6">Status</th>
                      <th className="py-3 px-6">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-600 text-sm font-light">
                    {payments.map((payment) => (
                      <tr key={payment.id} className="border-b border-gray-200 hover:bg-gray-50">
                        <td className="py-3 px-6">{payment.receiptNumber}</td>
                        <td className="py-3 px-6">{new Date(payment.paymentDate).toLocaleDateString()}</td>
                        <td className="py-3 px-6">₹{parseFloat(payment.amount).toLocaleString()}</td>
                        <td className="py-3 px-6">{payment.paymentMethod}</td>
                        <td className="py-3 px-6">{payment.paymentType}</td>
                        <td className="py-3 px-6">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            payment.paymentStatus === 'Completed' ? 'bg-green-100 text-green-800' :
                            payment.paymentStatus === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {payment.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-6">
                          <button 
                            onClick={() => downloadReceipt({
                              receiptNumber: payment.receiptNumber,
                              studentId: paymentData.student.id,
                              studentName: paymentData.student.name,
                              department: paymentData.student.department,
                              amount: payment.amount,
                              paymentMethod: payment.paymentMethod,
                              transactionId: payment.transactionId,
                              date: new Date(payment.paymentDate).toLocaleDateString('en-IN'),
                              time: new Date(payment.paymentDate).toLocaleTimeString('en-IN'),
                              totalFees: paymentData.fees.totalFees,
                              paidAmount: paymentData.fees.paidAmount,
                              pendingAmount: paymentData.fees.pendingAmount
                            })}
                            className="text-blue-600 hover:underline"
                          >
                            Download Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            
            {/* Pagination */}
            {paymentData?.pagination && paymentData.pagination.totalPages > 1 && (
              <div className="mt-6 flex justify-center">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">
                    Page {paymentData.pagination.page} of {paymentData.pagination.totalPages}
                  </span>
                </div>
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div className="p-4 lg:p-6">
      <div className="bg-white p-4 lg:p-6 rounded-2xl shadow-md border border-gray-200">
        {renderOnlineFeesContent()}
      </div>
    </div>
  );
};

export default OnlineFees;