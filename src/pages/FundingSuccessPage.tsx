import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, XCircle, RefreshCw, ArrowLeft, Eye } from "lucide-react";

type VerificationResult = {
    message: string;
    reference: string;
    amount: number;
    newBalance: number;
    status: string;
};

const formatNaira = (v: number) => {
    return `₦${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
};

export default function FundingSuccessPage() {
    const [isVerifying, setIsVerifying] = useState(true);
    const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
    const [error, setError] = useState<string>("");
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [showErrorModal, setShowErrorModal] = useState(false);
    const [countdown, setCountdown] = useState(5);

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const verifyPaymentImmediately = async (reference: string) => {
        try {
            setIsVerifying(true);
            setError("");

            console.log('Verifying payment:', reference);

            const token = localStorage.getItem('token');
            const response = await axios.get(
                `http://localhost:3000/api/wallet/verify-payment/${reference}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            console.log('Full verification response:', response.data); // Debug log

            // FIXED: Check for both 'SUCCESS' and 'success' (case-insensitive)
            const status = response.data.status?.toLowerCase();
            if (response.status === 200 && status === 'success') {
                console.log('Payment verified successfully');
                const result: VerificationResult = {
                    message: response.data.message || 'Payment verified successfully',
                    reference: response.data.reference || reference,
                    amount: parseFloat(response.data.amount || 0),
                    newBalance: parseFloat(response.data.newBalance || response.data.balance || 0),
                    status: response.data.status,
                };
                setVerificationResult(result);
                setShowSuccessModal(true);

                // Update local storage balance
                localStorage.setItem('balance', result.newBalance.toString());

                // Clean up pending funding data
                localStorage.removeItem('pendingFundAmount');
                localStorage.removeItem('pendingFundReference');

                // Start countdown for auto-redirect
                startCountdown();
            } else {
                throw new Error(response.data.error || response.data.message || 'Payment verification failed');
            }
        } catch (err: any) {
            console.error('Payment verification error:', err.response?.data || err.message);
            const errorMessage = err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to verify payment';
            setError(errorMessage);
            setShowErrorModal(true);
        } finally {
            setIsVerifying(false);
        }
    };

    const startCountdown = () => {
        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    navigate('/dashboard');
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const handleRetryVerification = () => {
        const reference = searchParams.get('reference');
        if (reference) {
            setShowErrorModal(false);
            verifyPaymentImmediately(reference);
        }
    };

    const handleGoToDashboard = () => {
        navigate('/dashboard');
    };

    useEffect(() => {
        const reference = searchParams.get('reference');
        if (!reference) {
            setError('No payment reference found in URL');
            setShowErrorModal(true);
            setIsVerifying(false);
            return;
        }

        verifyPaymentImmediately(reference);
    }, [searchParams]);

    // Loading State
    if (isVerifying) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <div className="bg-white shadow-xl rounded-xl max-w-md w-full mx-4 p-8">
                    <div className="text-center">
                        <div className="mx-auto mb-6">
                            <RefreshCw size={64} className="text-blue-600 animate-spin mx-auto" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Verifying Payment</h2>
                        <p className="text-gray-600 mb-4">
                            Please wait while we confirm your payment with our payment processor.
                        </p>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                            <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }}></div>
                        </div>
                        <p className="text-sm text-gray-500 mt-3">This usually takes a few seconds</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center">
            <div className="bg-white shadow-xl rounded-xl max-w-md w-full mx-4">
                {/* Header */}
                <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-gray-900">Payment Status</h2>
                        <button
                            onClick={() => navigate('/dashboard')}
                            className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                        >
                            <ArrowLeft size={20} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6">
                    {verificationResult ? (
                        <div className="text-center">
                            <div className="mx-auto mb-4">
                                <CheckCircle size={64} className="text-green-600 mx-auto" />
                            </div>
                            <h3 className="text-xl font-bold text-green-600 mb-2">Payment Successful!</h3>
                            <p className="text-gray-600 mb-6">Your wallet has been funded successfully</p>

                            <div className="space-y-4">
                                <div className="bg-gray-50 rounded-lg p-4">
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <span className="text-gray-500">Amount Added:</span>
                                            <p className="font-bold text-green-600">{formatNaira(verificationResult.amount)}</p>
                                        </div>
                                        <div>
                                            <span className="text-gray-500">New Balance:</span>
                                            <p className="font-bold text-blue-600">{formatNaira(verificationResult.newBalance)}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-blue-50 rounded-lg p-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-gray-600">Reference:</span>
                                        <span className="text-sm font-mono text-blue-600">{verificationResult.reference}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 space-y-3">
                                <button
                                    onClick={handleGoToDashboard}
                                    className="w-full inline-flex items-center justify-center px-4 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-medium"
                                >
                                    <Eye size={16} className="mr-2" />
                                    View Wallet Dashboard
                                </button>

                                <p className="text-sm text-gray-500">
                                    Redirecting automatically in {countdown} seconds...
                                </p>
                            </div>
                        </div>
                    ) : error ? (
                        <div className="text-center">
                            <div className="mx-auto mb-4">
                                <XCircle size={64} className="text-red-600 mx-auto" />
                            </div>
                            <h3 className="text-xl font-bold text-red-600 mb-2">Verification Failed</h3>
                            <p className="text-gray-600 mb-4">{error}</p>

                            <div className="space-y-3">
                                <button
                                    onClick={handleRetryVerification}
                                    className="w-full inline-flex items-center justify-center px-4 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 font-medium"
                                >
                                    <RefreshCw size={16} className="mr-2" />
                                    Retry Verification
                                </button>

                                <button
                                    onClick={handleGoToDashboard}
                                    className="w-full inline-flex items-center justify-center px-4 py-3 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium"
                                >
                                    Return to Dashboard
                                </button>
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>

            {/* Success Modal */}
            {showSuccessModal && verificationResult && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="bg-white shadow-xl rounded-xl max-w-sm w-full mx-4 p-6">
                        <div className="text-center">
                            <div className="mx-auto mb-4">
                                <CheckCircle size={48} className="text-green-600 mx-auto" />
                            </div>
                            <h4 className="text-lg font-bold text-gray-900 mb-2">Funding Complete!</h4>
                            <p className="text-green-600 font-semibold mb-4">
                                +{formatNaira(verificationResult.amount)} added to your wallet
                            </p>
                            <div className="flex justify-center gap-2">
                                <button
                                    onClick={() => {
                                        setShowSuccessModal(false);
                                        handleGoToDashboard();
                                    }}
                                    className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 text-sm"
                                >
                                    Continue
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Error Modal */}
            {showErrorModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="bg-white shadow-xl rounded-xl max-w-sm w-full mx-4 p-6">
                        <div className="text-center">
                            <div className="mx-auto mb-4">
                                <XCircle size={48} className="text-red-600 mx-auto" />
                            </div>
                            <h4 className="text-lg font-bold text-gray-900 mb-2">Verification Failed</h4>
                            <p className="text-red-600 text-sm mb-4">{error}</p>
                            <div className="flex justify-center gap-2">
                                <button
                                    onClick={handleRetryVerification}
                                    className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-sm"
                                >
                                    Retry
                                </button>
                                <button
                                    onClick={() => {
                                        setShowErrorModal(false);
                                        handleGoToDashboard();
                                    }}
                                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};