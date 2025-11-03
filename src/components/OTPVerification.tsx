import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface OTPVerificationProps {
    email?: string;
}

const OTPVerification: React.FC<OTPVerificationProps> = ({ email: propEmail }) => {
    const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
    const [loading, setLoading] = useState(false);
    const [generalError, setGeneralError] = useState<string | null>(null);
    const [resendCooldown, setResendCooldown] = useState(0);
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
    const navigate = useNavigate();
    const location = useLocation();

    // Get email from props or route state
    const email = propEmail || location.state?.email || '';

    useEffect(() => {
        if (!email) {
            setGeneralError('No email provided. Please sign up again.');
            setTimeout(() => navigate('/signup'), 3000);
        }
        inputRefs.current[0]?.focus();
    }, [email, navigate]);

    useEffect(() => {
        if (resendCooldown > 0) {
            const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [resendCooldown]);

    const handleInputChange = (index: number, value: string) => {
        if (value.length > 1) return;
        const newOtp = [...otp];
        newOtp[index] = value.replace(/\D/g, '');
        setOtp(newOtp);

        if (generalError) setGeneralError(null);

        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const validateForm = (): boolean => {
        const otpCode = otp.join('');
        if (otpCode.length !== 6) {
            setGeneralError('Please enter all 6 digits');
            return false;
        }
        if (!email) {
            setGeneralError('Email is required.');
            return false;
        }
        return true;
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setGeneralError(null);
        setLoading(true);

        if (!validateForm()) {
            setLoading(false);
            return;
        }

        try {
            console.log('Sending OTP verification:', { email, otp: otp.join('') });
            const response = await fetch('http://localhost:3000/api/auth/verify-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, otp: otp.join('') }),
            });

            const data = await response.json();
            console.log('OTP verify response:', { status: response.status, data });

            if (response.ok && data.status !== 'error') {
                localStorage.setItem('token', data.token);
                if (data.walletNumber) localStorage.setItem('walletNumber', data.walletNumber);
                if (data.fullName) localStorage.setItem('fullName', data.fullName);
                if (data.email) localStorage.setItem('email', data.email);
                if (data.phoneNumber) localStorage.setItem('phoneNumber', data.phoneNumber);
                navigate('/dashboard');
            } else {
                setGeneralError(data.error || 'Invalid OTP. Please try again.');
            }
        } catch (err) {
            console.error('OTP verification error:', err);
            setGeneralError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleResendOTP = async () => {
        if (resendCooldown > 0) return;

        try {
            console.log('Resending OTP to:', { email });
            const response = await fetch('http://localhost:3000/api/auth/send-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });

            const data = await response.json();
            console.log('Resend OTP response:', { status: response.status, data });

            if (response.ok && data.status !== 'error') {
                setResendCooldown(30);
                setGeneralError(null);
            } else {
                setGeneralError(data.error || 'Failed to resend OTP. Please try again.');
            }
        } catch (err) {
            console.error('Resend OTP error:', err);
            setGeneralError('Network error. Please try again.');
        }
    };

    return (
        <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden bg-gray-100">
            <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-8 lg:p-12 bg-white shadow-lg">
                <div className="w-full max-w-md space-y-6 text-center">
                    <div className="flex flex-col items-center">
                        <p className="text-6xl font-extrabold text-[#180ef1] mb-2">C</p>
                        <h2 className="text-3xl font-bold text-gray-900">Cointo</h2>
                    </div>
                    <h1 className="text-2xl font-semibold text-gray-900">Verify Your Email</h1>
                    <p className="text-sm text-gray-600">
                        We've sent a 6-digit code to<br />
                        <strong>{email || 'your email'}</strong>
                    </p>

                    {generalError && (
                        <p className="text-sm text-red-600 bg-red-100 p-3 rounded-lg shadow-sm">
                            {generalError}
                        </p>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="flex gap-2 justify-center">
                            {otp.map((digit, index) => (
                                <input
                                    key={index}
                                    ref={(el) => { (inputRefs.current[index] = el) }}
                                    type="text"
                                    maxLength={1}
                                    value={digit}
                                    onChange={(e) => handleInputChange(index, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(index, e)}
                                    className={`w-12 h-14 text-center text-xl font-bold border ${generalError ? 'border-red-500' : 'border-gray-300'} rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] transition`}
                                    aria-label={`OTP digit ${index + 1}`}
                                />
                            ))}
                        </div>
                        <button
                            type="submit"
                            className={`w-full p-3 rounded-full shadow-md text-white transition ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#180ef1] hover:bg-[#180ef1]/90 focus:ring-2 focus:ring-[#180ef1] focus:ring-offset-2'}`}
                            disabled={loading}
                        >
                            {loading ? 'Verifying...' : 'Verify Email'}
                        </button>
                    </form>
                    <p className="text-sm text-gray-600">Didn't receive the code?</p>
                    <button
                        onClick={handleResendOTP}
                        disabled={resendCooldown > 0}
                        className={`text-sm ${resendCooldown > 0 ? 'text-gray-400 cursor-not-allowed' : 'text-[#180ef1] hover:text-[#180ef1]/80'} underline transition`}
                    >
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                    </button>
                    <div className="mt-6">
                        <a
                            href="/login"
                            onClick={(e) => {
                                e.preventDefault();
                                navigate('/login');
                            }}
                            className="text-sm text-[#180ef1] hover:text-[#180ef1]/80 transition"
                        >
                            ← Back to Login
                        </a>
                    </div>
                </div>
            </div>
            <div className="flex-1 bg-[#180ef1] text-white flex flex-col justify-center items-center p-6 sm:p-8 lg:p-12">
                <img
                    src="/dashhboard.png"
                    alt="Dashboard preview"
                    className="w-full max-w-md object-cover rounded-xl shadow-lg mb-6"
                    onError={(e) => (e.currentTarget.src = '/fallback-image.png')}
                />
                <p className="text-4xl sm:text-5xl font-extrabold text-center mb-4">Secure & Trusted</p>
                <p className="text-lg text-center font-medium">Your security is our top priority!</p>
            </div>
        </div>
    );
};

export default OTPVerification;
