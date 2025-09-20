import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface SignupData {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
}

const Signup: React.FC = () => {
    const [formData, setFormData] = useState<SignupData>({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Partial<SignupData>>({});
    const [generalError, setGeneralError] = useState<string | null>(null);
    const navigate = useNavigate();
    const API_BASE_URL = 'http://localhost:3000/api';

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value,
        }));
        if (errors[name as keyof SignupData]) {
            setErrors(prev => ({
                ...prev,
                [name]: '',
            }));
        }
        setGeneralError(null);
    };

    const validateForm = (): boolean => {
        const newErrors: Partial<SignupData> = {};

        if (!formData.firstName.trim()) {
            newErrors.firstName = 'First name is required';
        }

        if (!formData.lastName.trim()) {
            newErrors.lastName = 'Last name is required';
        }

        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = 'Please enter a valid email';
        }

        if (!formData.phone.trim()) {
            newErrors.phone = 'Phone number is required';
        } else if (!/^\+?\d{10,15}$/.test(formData.phone)) {
            newErrors.phone = 'Please enter a valid phone number (10-15 digits, optional +)';
        }

        if (!formData.password.trim()) {
            newErrors.password = 'Password is required';
        } else if (formData.password.length < 8) {
            newErrors.password = 'Password must be at least 8 characters';
        }

        if (!formData.confirmPassword.trim()) {
            newErrors.confirmPassword = 'Please confirm your password';
        } else if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setGeneralError(null);
        if (!validateForm()) return;

        setLoading(true);

        try {
            console.log('Sending signup request:', formData);
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await response.json();
            console.log('Signup response:', { status: response.status, data });

            if (response.ok && data.status !== 'error') {
                console.log('Sending OTP request:', { email: formData.email });
                const otpResponse = await fetch(`${API_BASE_URL}/auth/send-otp`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: formData.email }),
                });

                const otpData = await otpResponse.json();
                console.log('OTP response:', { status: otpResponse.status, data: otpData });

                if (otpResponse.ok && otpData.status !== 'error') {
                    navigate('/otp', {
                        state: { email: formData.email },
                    });
                } else {
                    setGeneralError(otpData.error || 'Failed to send OTP. Please try again.');
                }
            } else {
                setGeneralError(data.error || 'Sign up failed. Please try again.');
            }
        } catch (error: any) {
            console.error('Error during signup/OTP:', error);
            setGeneralError('Network error. Please check your connection and try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden bg-gray-100">
            <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-8 lg:p-12 bg-white shadow-lg">
                <div className="w-full max-w-md space-y-6">
                    <div className="flex flex-col items-center">
                        <p className="text-6xl font-extrabold text-[#180ef1] mb-2">C</p>
                        <h2 className="text-3xl font-bold text-gray-900">Cointo</h2>
                    </div>
                    <h1 className="text-2xl font-semibold text-center text-gray-900">Create your account</h1>
                    <p className="text-sm text-gray-600 text-center">Enter your details to get started with Cointo.</p>

                    {generalError && (
                        <p className="text-sm text-red-600 bg-red-100 p-3 rounded-lg text-center shadow-sm">
                            {generalError}
                        </p>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="flex-1">
                                <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
                                    First Name
                                </label>
                                <input
                                    id="firstName"
                                    type="text"
                                    name="firstName"
                                    placeholder="John"
                                    value={formData.firstName}
                                    onChange={handleInputChange}
                                    className={`mt-1 w-full p-3 border ${errors.firstName ? 'border-red-500' : 'border-gray-300'} rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] placeholder-gray-400 transition`}
                                    required
                                    aria-label="First Name"
                                />
                                {errors.firstName && <p className="text-sm text-red-600 mt-1">{errors.firstName}</p>}
                            </div>
                            <div className="flex-1">
                                <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
                                    Last Name
                                </label>
                                <input
                                    id="lastName"
                                    type="text"
                                    name="lastName"
                                    placeholder="Doe"
                                    value={formData.lastName}
                                    onChange={handleInputChange}
                                    className={`mt-1 w-full p-3 border ${errors.lastName ? 'border-red-500' : 'border-gray-300'} rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] placeholder-gray-400 transition`}
                                    required
                                    aria-label="Last Name"
                                />
                                {errors.lastName && <p className="text-sm text-red-600 mt-1">{errors.lastName}</p>}
                            </div>
                        </div>
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                                Email Address
                            </label>
                            <input
                                id="email"
                                type="email"
                                name="email"
                                placeholder="you@example.com"
                                value={formData.email}
                                onChange={handleInputChange}
                                className={`mt-1 w-full p-3 border ${errors.email ? 'border-red-500' : 'border-gray-300'} rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] placeholder-gray-400 transition`}
                                required
                                aria-label="Email Address"
                            />
                            {errors.email && <p className="text-sm text-red-600 mt-1">{errors.email}</p>}
                        </div>
                        <div>
                            <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                                Phone Number
                            </label>
                            <input
                                id="phone"
                                type="tel"
                                name="phone"
                                placeholder="+2341234567890"
                                value={formData.phone}
                                onChange={handleInputChange}
                                className={`mt-1 w-full p-3 border ${errors.phone ? 'border-red-500' : 'border-gray-300'} rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] placeholder-gray-400 transition`}
                                required
                                aria-label="Phone Number"
                            />
                            {errors.phone && <p className="text-sm text-red-600 mt-1">{errors.phone}</p>}
                        </div>
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    placeholder="••••••••"
                                    value={formData.password}
                                    onChange={handleInputChange}
                                    className={`mt-1 w-full p-3 border ${errors.password ? 'border-red-500' : 'border-gray-300'} rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] placeholder-gray-400 transition`}
                                    required
                                    aria-label="Password"
                                />
                                <span
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? '🙈' : '👁'}
                                </span>
                            </div>
                            {errors.password && <p className="text-sm text-red-600 mt-1">{errors.password}</p>}
                        </div>
                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                                Confirm Password
                            </label>
                            <div className="relative">
                                <input
                                    id="confirmPassword"
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    name="confirmPassword"
                                    placeholder="••••••••"
                                    value={formData.confirmPassword}
                                    onChange={handleInputChange}
                                    className={`mt-1 w-full p-3 border ${errors.confirmPassword ? 'border-red-500' : 'border-gray-300'} rounded-lg shadow-sm focus:ring-2 focus:ring-[#180ef1] focus:border-[#180ef1] placeholder-gray-400 transition`}
                                    required
                                    aria-label="Confirm Password"
                                />
                                <span
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                >
                                    {showConfirmPassword ? '🙈' : '👁'}
                                </span>
                            </div>
                            {errors.confirmPassword && (
                                <p className="text-sm text-red-600 mt-1">{errors.confirmPassword}</p>
                            )}
                        </div>
                        <button
                            type="submit"
                            className={`w-full p-3 rounded-full shadow-md text-white transition ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#180ef1] hover:bg-[#180ef1]/90 focus:ring-2 focus:ring-[#180ef1] focus:ring-offset-2'}`}
                            disabled={loading}
                        >
                            {loading ? 'Creating Account...' : 'Sign Up'}
                        </button>
                    </form>
                    <div className="text-center">
                        <span className="text-gray-500 text-sm">or</span>
                    </div>
                    <p className="text-sm text-[#180ef1] text-center">
                        Already have an account?{' '}
                        <a
                            href="/login"
                            onClick={(e) => {
                                e.preventDefault();
                                navigate('/login');
                            }}
                            className="text-[#180ef1] hover:text-[#180ef1]/80 transition"
                        >
                            Log In
                        </a>
                    </p>
                </div>
            </div>
            <div className="flex-1 bg-[#180ef1] text-white flex flex-col justify-center items-center p-6 sm:p-8 lg:p-12">
                <img
                    src="/dashhboard.png"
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

export default Signup;