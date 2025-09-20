import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ForgotPassword: React.FC = () => {
    const [email, setEmail] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [generalError, setGeneralError] = useState<string | null>(null);
    const [success, setSuccess] = useState<boolean>(false);
    const navigate = useNavigate();

    const validateForm = (): boolean => {
        if (!email.trim()) {
            setGeneralError('Email address is required');
            return false;
        }
        if (!/\S+@\S+\.\S+/.test(email)) {
            setGeneralError('Please enter a valid email address');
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
            const response = await fetch('http://localhost:3000/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to send reset email');
            }

            setSuccess(true);
            setTimeout(() => {
                navigate('/otp', { state: { email } });
            }, 2000);

        } catch (err: any) {
            setGeneralError(err.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden bg-gray-100">
            {/* Left side: Forgot Password form */}
            <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-8 lg:p-12 bg-white shadow-lg">
                <div className="w-full max-w-md space-y-6">
                    {/* Logo */}
                    <div className="flex flex-col items-center">
                        <p className="text-6xl font-extrabold text-[#180ef1] mb-2">C</p>
                        <h2 className="text-3xl font-bold text-gray-900">Cointo</h2>
                    </div>

                    {!success ? (
                        <>
                            <h1 className="text-2xl font-semibold text-center text-gray-900">Forgot Password?</h1>
                            <p className="text-sm text-gray-600 text-center">
                                No worries! Enter your email address and we'll send you a code to reset your password.
                            </p>

                            {generalError && (
                                <p className="text-sm text-red-600 bg-red-100 p-3 rounded-lg text-center shadow-sm">
                                    {generalError}
                                </p>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div>
                                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                                        Email Address
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className={`mt-1 w-full p-3 border ${generalError ? 'border-red-500' : 'border-gray-300'} rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] placeholder-gray-400 transition`}
                                        required
                                        aria-label="Email Address"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className={`w-full p-3 rounded-full shadow-md text-white transition ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#180ef1] hover:bg-[#180ef1]/90 focus:ring-2 focus:ring-[#180ef1] focus:ring-offset-2'}`}
                                    disabled={loading}
                                >
                                    {loading ? 'Sending...' : 'Send Reset Code'}
                                </button>
                            </form>
                        </>
                    ) : (
                        <div className="text-center space-y-4">
                            <div className="text-6xl text-green-600 mb-4">✓</div>
                            <h1 className="text-2xl font-semibold text-green-600">Email Sent!</h1>
                            <p className="text-sm text-gray-600">
                                We've sent a verification code to<br />
                                <strong>{email}</strong>
                            </p>
                            <p className="text-xs text-gray-500">Redirecting to verification page...</p>
                        </div>
                    )}

                    <div className="text-center mt-6">
                        <span className="text-gray-500 text-sm">Remember your password? </span>
                        <div className="mt-2">
                            <a
                                href="/login"
                                onClick={(e) => {
                                    e.preventDefault();
                                    navigate('/login');
                                }}
                                className="text-[#180ef1] hover:text-[#180ef1]/80 transition text-sm"
                            >
                                ← Back to Login
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right side: Preview */}
            <div className="flex-1 bg-[#180ef1] text-white flex flex-col justify-center items-center p-6 sm:p-8 lg:p-12">
                <img
                    src="/dashhboard.png"
                    alt="Dashboard preview"
                    className="w-full max-w-md object-cover rounded-xl shadow-lg mb-6"
                    onError={(e) => (e.currentTarget.src = '/fallback-image.png')}
                />
                <p className="text-4xl sm:text-5xl font-extrabold text-center mb-4">
                    Password Recovery
                </p>
                <p className="text-lg text-center font-medium">Get back to managing your portfolio in no time!</p>
            </div>
        </div>
    );
};

export default ForgotPassword;