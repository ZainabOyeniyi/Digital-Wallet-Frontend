import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login: React.FC = () => {
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
                throw new Error('Login failed');
            }

            const data = await response.json();
            // Store token, walletNumber, email, and fullName in localStorage
            localStorage.setItem('token', data.token);
            localStorage.setItem('walletNumber', data.user.walletNumber);
            localStorage.setItem('email', data.user.email);
            localStorage.setItem('balance', data.user.balance);
            const fullName = `${data.user.firstName} ${data.user.lastName}`;
            localStorage.setItem('fullName', fullName);
            console.log('localStorage after login:', {
                token: localStorage.getItem('token'),
                walletNumber: localStorage.getItem('walletNumber'),
                email: localStorage.getItem('email'),
                fullName: localStorage.getItem('fullName'),
                balance: localStorage.getItem('balance')
            });;
            navigate('/dashboard');
        } catch (err) {
            setError('Invalid credentials. Please try again.');
        }
    };

    return (
        <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden bg-gray-100">
            {/* Left side: Login form */}
            <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-8 lg:p-12 bg-white shadow-lg">
                <div className="w-full max-w-sm space-y-6">
                    {/* Logo */}
                    <div className="flex flex-col items-center">
                        <p className="text-6xl font-extrabold text-[#180ef1] mb-2">C</p>
                        <h2 className="text-3xl font-bold text-gray-900">Cointo</h2>
                    </div>

                    <h1 className="text-2xl font-semibold text-center text-gray-900">Log in to your account</h1>
                    <p className="text-sm text-gray-600 text-center">Enter your email and password to access your portfolio.</p>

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
                                className="mt-1 w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] placeholder-gray-400 transition"
                                required
                                aria-label="Email Address"
                            />
                        </div>
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type="password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="mt-1 w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] placeholder-gray-400 transition"
                                    required
                                    aria-label="Password"
                                />
                                <span
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer"
                                    aria-label="Toggle password visibility"
                                >
                                    👁
                                </span>
                            </div>
                        </div>
                        {/* <a
                            href="/forgot-password"
                            className="text-sm text-[#180ef1] hover:text-[#180ef1]/80 transition block"
                        >
                            Forgot password?
                        </a> */}
                        <button
                            type="submit"
                            className="w-full bg-[#180ef1] text-white p-3 rounded-full hover:bg-[#180ef1]/90 focus:ring-2 focus:ring-[#180ef1] focus:ring-offset-2 shadow-md transition"
                        >
                            Login
                        </button>
                    </form>

                    {error && (
                        <p className="text-sm text-red-600 bg-red-100 p-3 rounded-lg text-center shadow-sm">
                            {error}
                        </p>
                    )}

                    <div className="text-center">
                        <span className="text-gray-500 text-sm">or</span>
                    </div>

                    <p className="text-sm text-[#180ef1] text-center">
                        Don't have an account?{' '}
                        <a href="/signup" className="text-[#180ef1] hover:text-[#180ef1]/80 transition">
                            Sign up
                        </a>
                    </p>
                </div>
            </div>

            {/* Right side: Preview */}
            <div className="flex-1 bg-[#180ef1] text-white flex flex-col justify-center items-center p-6 sm:p-8 lg:p-12">
                <img
                    src="./public/dashhboard.png"
                    alt="Dashboard preview"
                    className="w-full max-w-md object-cover rounded-xl shadow-lg mb-6"
                    onError={(e) => (e.currentTarget.src = '/fallback-image.png')}
                />
                <p className="text-4xl sm:text-5xl font-extrabold text-center mb-4">
                    Manage your portfolio with ease.
                </p>
                <p className="text-lg text-center font-medium">Join the Coinito community today!</p>
            </div>
        </div>
    );
};

export default Login;