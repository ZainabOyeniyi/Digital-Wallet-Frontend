import React, { useMemo, useState, useEffect } from "react";
import axios from "axios";
import { v4 as uuidv4 } from 'uuid';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
    Legend,
} from "recharts";
import {
    Home,
    LogOut,
    ArrowUpRight,
    ArrowDownLeft,
    Send,
    BarChart3,
    Plus,
    Minus,
    Eye,
    EyeOff,
    Menu,
    AlertCircle,
    CheckCircle,
    Clock,
} from "lucide-react";

type Transaction = {
    id: string;
    createdAt: string;
    type: "CREDIT" | "DEBIT";
    amount: number;
    description?: string;
    status?: string;
};

// Official Paystack test bank codes for Nigeria
const PAYSTACK_BANKS = {
    '044': 'Access Bank',
    '014': 'Afribank Nigeria Plc',
    '023': 'Citibank Nigeria',
    '050': 'Ecobank Nigeria',
    '214': 'First City Monument Bank',
    '011': 'First Bank of Nigeria',
    '070': 'Fidelity Bank',
    '058': 'Guaranty Trust Bank',
    '030': 'Heritage Bank',
    '301': 'Jaiz Bank',
    '082': 'Keystone Bank',
    '221': 'Stanbic IBTC Bank',
    '068': 'Standard Chartered Bank',
    '232': 'Sterling Bank',
    '032': 'Union Bank of Nigeria',
    '033': 'United Bank For Africa',
    '215': 'Unity Bank',
    '035': 'Wema Bank',
    '057': 'Zenith Bank',
    '076': 'Polaris Bank'
};

// Paystack test accounts (aligned with backend and Paystack documentation)
const TEST_ACCOUNTS = {
    SUCCESS: '0000000000', // Paystack official success account
    PENDING: '1234567890', // Frontend-specific pending (mapped in backend)
    FAILED: '9999999999',  // Paystack official failed account
    TRANSFER: '0001234567', // Paystack official transfer test
    LEGACY_SUCCESS: '0123456789', // Frontend legacy success (mapped in backend)
};

const handleLogout = () => {
    const confirmLogout = window.confirm("Are you sure you want to logout?");
    if (confirmLogout) {
        // Clear localStorage since we're using it for demo
        localStorage.clear();
        alert('Logged out successfully!');
        // In a real app, redirect to login
        window.location.href = '/login';
    }
};

const formatNaira = (v: number) => {
    return `₦${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
};

const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "Unknown Date";
    return d.toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
};

export default function Dashboard() {
    // State initialization with localStorage fallback
    const [walletNumber, setWalletNumber] = useState<string>(localStorage.getItem('walletNumber') || '9125620446');
    const [balance, setBalance] = useState<number>(Number(localStorage.getItem('balance')) || 50000);
    const [fullName, setFullName] = useState<string>(localStorage.getItem('fullName') || 'Demo User');
    const [showBalance, setShowBalance] = useState(true);
    const [activeTab, setActiveTab] = useState("dashboard");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isTestMode] = useState(true); // Always true for this demo

    // Modals state
    const [showFund, setShowFund] = useState(false);
    const [showWithdraw, setShowWithdraw] = useState(false);
    const [showTransfer, setShowTransfer] = useState(false);

    // Form state
    const [fundAmount, setFundAmount] = useState<string>("");
    const [withdrawAmount, setWithdrawAmount] = useState<string>("");
    const [bankCode, setBankCode] = useState<string>("057"); // Default to Zenith Bank for test mode
    const [accountNumber, setAccountNumber] = useState<string>("");
    const [resolvedAccountName, setResolvedAccountName] = useState<string>("");
    const [transferAmount, setTransferAmount] = useState<string>("");
    const [transferRecipient, setTransferRecipient] = useState<string>("");
    const [isResolvingAccount, setIsResolvingAccount] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    // Transactions state
    const [transactions, setTransactions] = useState<Transaction[]>([]);

    // Update localStorage when state changes
    useEffect(() => {
        localStorage.setItem('walletNumber', walletNumber);
        localStorage.setItem('balance', balance.toString());
        localStorage.setItem('fullName', fullName);
    }, [walletNumber, balance, fullName]);

    // Fetch transaction history from backend
    const fetchTransactions = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get('http://localhost:3000/api/transactions/history', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            setTransactions(response.data.transactions || []);
        } catch (error) {
            console.error('Failed to fetch transactions:', error);
            alert('Failed to fetch transaction history. Please try again.');
        }
    };

    // Fetch balance from backend
    const fetchBalance = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get('http://localhost:3000/api/wallet/balance', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            setBalance(response.data.balance || 0);
            setWalletNumber(response.data.walletNumber || walletNumber);
            setFullName(response.data.fullName || fullName);
        } catch (error) {
            console.error('Failed to fetch balance:', error);
            alert('Failed to fetch wallet balance. Please try again.');
        }
    };

    // Fetch on mount
    useEffect(() => {
        fetchTransactions();
        fetchBalance();
    }, []);

    const chartData = useMemo(() => {
        const grouped: Record<string, { credit: number; debit: number }> = {};
        transactions.forEach((t) => {
            const d = t.createdAt.split('T')[0];
            if (!grouped[d]) grouped[d] = { credit: 0, debit: 0 };
            if (t.type === "CREDIT") grouped[d].credit += t.amount;
            else grouped[d].debit += t.amount;
        });
        const keys = Object.keys(grouped).sort();
        return keys.map((k) => ({ date: k, ...grouped[k] }));
    }, [transactions]);

    const sidebarItems = [
        { id: "dashboard", label: "Dashboard", icon: Home },
        { id: "logout", label: "Logout", icon: LogOut },
    ];

    // Clear withdraw form
    const clearWithdrawForm = () => {
        setWithdrawAmount("");
        setBankCode("057"); // Reset to Zenith Bank
        setAccountNumber("");
        setResolvedAccountName("");
        setIsResolvingAccount(false);
    };

    // Resolve account number with backend
    const resolveAccount = async (accountNumber: string, bankCode: string) => {
        if (!accountNumber || !bankCode || accountNumber.length !== 10 || bankCode.length < 3) {
            alert('Please enter a valid 10-digit account number and select a bank.');
            return false;
        }

        if (isTestMode && bankCode !== '057') {
            alert('In test mode, please use Zenith Bank (057) for test accounts.');
            return false;
        }

        setIsResolvingAccount(true);

        try {
            const token = localStorage.getItem('token');
            const response = await axios.post('http://localhost:3000/api/wallet/verify-account', {
                accountNumber,
                bankCode
            }, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.data.status === 'success') {
                setResolvedAccountName(response.data.accountName || '');
                return true;
            } else {
                alert(response.data.message || 'Account resolution failed.');
                return false;
            }
        } catch (error: any) {
            console.error('Account resolution failed:', error);
            const message = error.response?.data?.message || 'Account resolution failed. Please try again.';
            alert(message);
            return false;
        } finally {
            setIsResolvingAccount(false);
        }
    };

    const handleFund = async () => {
        const amount = Number(fundAmount);
        if (!amount || amount < 100) {
            alert('Enter a valid amount (minimum ₦100).');
            return;
        }

        setIsProcessing(true);

        try {
            const token = localStorage.getItem('token');
            const response = await axios.post('http://localhost:3000/api/wallet/fund', {
                amount
            }, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.data.status === 'success' && response.data.authorization_url) {
                localStorage.setItem('pendingFundAmount', amount.toString());
                localStorage.setItem('pendingFundReference', response.data.reference);
                window.location.href = response.data.authorization_url;
            } else {
                alert(response.data.message || 'Failed to initialize funding.');
            }
        } catch (error: any) {
            console.error('Funding failed:', error);
            const message = error.response?.data?.message || 'Funding failed. Please try again.';
            alert(message);
        } finally {
            setIsProcessing(false);
            setFundAmount('');
            setShowFund(false);
        }
    };

    const handleWithdraw = async () => {
        const amount = Number(withdrawAmount);
        if (!amount || amount < 100) {
            alert("Enter a valid amount (minimum ₦100).");
            return;
        }
        if (!bankCode) {
            alert("Select a valid bank.");
            return;
        }
        if (!accountNumber || accountNumber.length !== 10) {
            alert("Enter a valid 10-digit account number.");
            return;
        }
        if (amount > balance) {
            alert("Insufficient balance.");
            return;
        }
        if (!resolvedAccountName) {
            const isValidAccount = await resolveAccount(accountNumber, bankCode);
            if (!isValidAccount) return;
        }

        setIsProcessing(true);

        try {
            const token = localStorage.getItem('token');
            const idempotencyKey = uuidv4();
            const response = await axios.post('http://localhost:3000/api/wallet/withdraw', {
                amount,
                bankCode,
                accountNumber,
                accountName: resolvedAccountName,
                idempotencyKey
            }, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.data.status === 'success' && response.data.reference) {
                await fetchBalance();
                await fetchTransactions();
                alert(`Withdrawal processed successfully! Reference: ${response.data.reference}`);
                clearWithdrawForm();
                setShowWithdraw(false);
            } else {
                alert(response.data.message || 'Withdrawal failed.');
            }
        } catch (error: any) {
            console.error('Withdrawal failed:', error);
            const message = error.response?.data?.message || 'Withdrawal failed. Please try again.';
            alert(message);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleTransfer = async () => {
        const amount = Number(transferAmount);
        if (!amount || amount < 100) {
            alert("Enter a valid amount (minimum ₦100).");
            return;
        }
        if (!transferRecipient || transferRecipient.length !== 10) {
            alert("Enter a valid 10-digit recipient wallet number.");
            return;
        }
        if (amount > balance) {
            alert("Insufficient balance.");
            return;
        }
        if (transferRecipient === walletNumber) {
            alert("Cannot transfer to your own wallet.");
            return;
        }

        setIsProcessing(true);

        try {
            const token = localStorage.getItem('token');
            const idempotencyKey = uuidv4();
            const response = await axios.post('http://localhost:3000/api/wallet/transfer', {
                amount,
                recipientWalletNumber: transferRecipient,
                idempotencyKey,
                description: `Transfer to ${transferRecipient}`
            }, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.data.status === 'success' && response.data.reference) {
                await fetchBalance();
                await fetchTransactions();
                alert(`Transfer processed successfully! Reference: ${response.data.reference}`);
                setTransferAmount("");
                setTransferRecipient("");
                setShowTransfer(false);
            } else {
                alert(response.data.message || 'Transfer failed.');
            }
        } catch (error: any) {
            console.error('Transfer failed:', error);
            const message = error.response?.data?.message || 'Transfer failed. Please try again.';
            alert(message);
        } finally {
            setIsProcessing(false);
        }
    };

    const totalCredits = transactions.filter(t => t.type === 'CREDIT').reduce((sum, t) => sum + t.amount, 0);
    const totalDebits = transactions.filter(t => t.type === 'DEBIT').reduce((sum, t) => sum + t.amount, 0);

    return (
        <div className="flex min-h-screen font-sans bg-gray-100">
            {/* Sidebar */}
            <div
                className={`fixed top-0 left-0 h-screen w-[280px] bg-white shadow-md border-r border-gray-200 transition-transform duration-300 z-50 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}
            >
                <div className="p-6 border-b border-gray-200">
                    <h4 className="mb-1 font-bold text-blue-600">Coinito</h4>
                    <p className="text-sm text-gray-500">Digital Wallet Platform</p>
                </div>
                <nav className="p-4 space-y-2">
                    {sidebarItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                className={`flex items-center w-full p-3 rounded-lg text-left text-sm font-medium transition-colors ${activeTab === item.id
                                    ? 'bg-blue-600 text-white'
                                    : 'text-gray-800 hover:bg-blue-50'
                                    }`}
                                onClick={() => {
                                    setActiveTab(item.id);
                                    setSidebarOpen(false);
                                    if (item.id === "logout") handleLogout();
                                }}
                            >
                                <Icon size={20} className="mr-3" />
                                {item.label}
                            </button>
                        );
                    })}
                </nav>
            </div>

            {/* Main Content */}
            <div className="flex-1 p-6 md:ml-[280px]">
                <div className="max-w-7xl mx-auto">
                    <div className="mb-6">
                        <div className="flex justify-between items-center">
                            <div>
                                <button
                                    className="md:hidden p-2 rounded-lg bg-white shadow-md mr-4"
                                    onClick={() => setSidebarOpen(!sidebarOpen)}
                                >
                                    <Menu size={24} className="text-gray-600" />
                                </button>
                                <h2 className="text-2xl font-bold text-gray-900">Welcome back, {fullName}!</h2>
                                <p className="text-sm text-gray-600">Here's what's happening with your wallet today.</p>
                            </div>
                        </div>
                    </div>


                    <div className="flex flex-wrap -mx-4">
                        <div className="w-full lg:w-2/3 px-4">
                            {/* Wallet Card */}
                            <div className="mb-6">
                                <div className="relative bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-lg rounded-xl p-6 min-h-[260px] transition-transform hover:-translate-y-1">
                                    <div
                                        className="absolute inset-0 opacity-20"
                                        style={{
                                            background: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.08'%3E%3Ccircle cx='30' cy='30' r='4'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
                                        }}
                                    ></div>
                                    <div className="relative">
                                        <div className="flex justify-between items-start mb-6">
                                            <div>
                                                <p className="text-sm opacity-80">Wallet Number</p>
                                                <h5 className="font-bold tracking-wider text-lg">{walletNumber}</h5>
                                            </div>
                                            <button
                                                className="p-1 hover:bg-white/20 rounded"
                                                onClick={() => setShowBalance(!showBalance)}
                                            >
                                                {showBalance ? <Eye size={20} /> : <EyeOff size={20} />}
                                            </button>
                                        </div>
                                        <div className="mb-6">
                                            <p className="text-sm opacity-80">Available Balance</p>
                                            <h2 className="text-3xl font-bold">
                                                {showBalance ? formatNaira(balance) : '₦ ****'}
                                            </h2>
                                        </div>
                                        <div className="flex gap-3 flex-wrap">
                                            <button
                                                className="inline-flex items-center px-4 py-2 rounded-full bg-white/90 text-gray-900 font-medium hover:bg-white transition-all hover:-translate-y-0.5"
                                                onClick={() => setShowFund(true)}
                                                disabled={isProcessing}
                                            >
                                                <Plus size={16} className="mr-2" />
                                                Fund Wallet
                                            </button>
                                            <button
                                                className="inline-flex items-center px-4 py-2 rounded-full border border-white/20 text-white font-medium hover:bg-white/10 transition-all hover:-translate-y-0.5"
                                                onClick={() => setShowWithdraw(true)}
                                                disabled={isProcessing}
                                            >
                                                <Minus size={16} className="mr-2" />
                                                Withdraw
                                            </button>
                                            <button
                                                className="inline-flex items-center px-4 py-2 rounded-full border border-white/20 text-white font-medium hover:bg-white/10 transition-all hover:-translate-y-0.5"
                                                onClick={() => setShowTransfer(true)}
                                                disabled={isProcessing}
                                            >
                                                <Send size={16} className="mr-2" />
                                                Transfer
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Analytics Chart */}
                            <div className="mb-6 bg-white shadow-md rounded-xl p-6 transition-transform hover:-translate-y-1">
                                <div className="flex justify-between items-center mb-4">
                                    <div>
                                        <h5 className="text-lg font-semibold text-gray-900">Transaction Analytics</h5>
                                        <p className="text-sm text-gray-600">Credits vs Debits over time</p>
                                    </div>
                                    <BarChart3 className="text-gray-500" size={24} />
                                </div>
                                <div className="h-80">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={chartData}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#6c757d" />
                                            <YAxis tick={{ fontSize: 12 }} stroke="#6c757d" />
                                            <Tooltip
                                                formatter={(value: any) => formatNaira(value)}
                                                labelStyle={{ color: '#495057' }}
                                                contentStyle={{
                                                    border: 'none',
                                                    borderRadius: '12px',
                                                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                                                }}
                                            />
                                            <Legend />
                                            <Line
                                                type="monotone"
                                                dataKey="credit"
                                                name="Credit"
                                                stroke="#10b981"
                                                strokeWidth={3}
                                                dot={{ r: 4, fill: '#10b981' }}
                                                activeDot={{ r: 6, fill: '#10b981' }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="debit"
                                                name="Debit"
                                                stroke="#ef4444"
                                                strokeWidth={3}
                                                dot={{ r: 4, fill: '#ef4444' }}
                                                activeDot={{ r: 6, fill: '#ef4444' }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Recent Transactions */}
                            <div className="bg-white shadow-md rounded-xl p-6">
                                <div className="flex justify-between items-center mb-4">
                                    <h5 className="text-lg font-semibold text-gray-900">Recent Transactions</h5>
                                </div>
                                <div className="space-y-0">
                                    {transactions.slice(0, 20).map((t) => (
                                        <div key={t.id} className="flex justify-between items-center py-4 border-b border-gray-100 last:border-b-0">
                                            <div className="flex items-center">
                                                <div
                                                    className="rounded-full flex items-center justify-center w-11 h-11 mr-3"
                                                    style={{ backgroundColor: t.type === "CREDIT" ? '#dcfce7' : '#fee2e2' }}
                                                >
                                                    {t.type === "CREDIT" ? (
                                                        <ArrowDownLeft size={20} className="text-green-600" />
                                                    ) : (
                                                        <ArrowUpRight size={20} className="text-red-600" />
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-gray-900">{t.description}</div>
                                                    <div className="text-sm text-gray-600 flex items-center">
                                                        {formatDate(t.createdAt)}
                                                        {t.status === 'PENDING' && <Clock size={14} className="ml-1 text-yellow-600" />}
                                                        {t.status === 'COMPLETED' && <CheckCircle size={14} className="ml-1 text-green-600" />}
                                                        {t.status === 'FAILED' && <AlertCircle size={14} className="ml-1 text-red-600" />}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className={`font-bold ${t.type === "CREDIT" ? "text-green-600" : "text-red-600"}`}>
                                                    {t.type === "CREDIT" ? "+" : "-"}{formatNaira(t.amount)}
                                                </div>
                                                <div className="text-sm text-gray-600">{t.status}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Right Sidebar */}
                        <div className="w-full lg:w-1/3 px-4">
                            {/* Balance Overview */}
                            <div className="mb-6 bg-white shadow-md rounded-xl p-6">
                                <h6 className="text-sm text-gray-600 font-semibold mb-3">Balance Overview</h6>
                                <div className="text-center mb-4">
                                    <h3 className="text-2xl font-bold text-blue-600">{formatNaira(balance)}</h3>
                                    <p className="text-sm text-gray-600">Total available balance</p>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 bg-green-50 rounded-lg text-center">
                                        <div className="text-lg font-bold text-green-600">{formatNaira(totalCredits)}</div>
                                        <div className="text-sm text-green-600 font-medium">Total Credits</div>
                                    </div>
                                    <div className="p-3 bg-red-50 rounded-lg text-center">
                                        <div className="text-lg font-bold text-red-600">{formatNaira(totalDebits)}</div>
                                        <div className="text-sm text-red-600 font-medium">Total Debits</div>
                                    </div>
                                </div>
                            </div>

                            {/* Test Account Info */}
                            <div className="mb-6 bg-blue-50 shadow-md rounded-xl p-6">
                                <h6 className="text-sm text-blue-800 font-semibold mb-3">Paystack Test Accounts</h6>
                                <div className="space-y-2">
                                    <div className="p-2 bg-white rounded text-sm">
                                        <div className="font-medium text-green-700">Success: {TEST_ACCOUNTS.SUCCESS}</div>
                                        <button
                                            className="text-xs text-blue-600 hover:underline"
                                            onClick={() => {
                                                setAccountNumber(TEST_ACCOUNTS.SUCCESS);
                                                setBankCode('057');
                                                resolveAccount(TEST_ACCOUNTS.SUCCESS, '057');
                                            }}
                                        >
                                            Use this account
                                        </button>
                                    </div>
                                    <div className="p-2 bg-white rounded text-sm">
                                        <div className="font-medium text-yellow-700">Pending: {TEST_ACCOUNTS.PENDING}</div>
                                        <button
                                            className="text-xs text-blue-600 hover:underline"
                                            onClick={() => {
                                                setAccountNumber(TEST_ACCOUNTS.PENDING);
                                                setBankCode('057');
                                                resolveAccount(TEST_ACCOUNTS.PENDING, '057');
                                            }}
                                        >
                                            Use this account
                                        </button>
                                    </div>
                                    <div className="p-2 bg-white rounded text-sm">
                                        <div className="font-medium text-red-700">Failed: {TEST_ACCOUNTS.FAILED}</div>
                                        <button
                                            className="text-xs text-blue-600 hover:underline"
                                            onClick={() => {
                                                setAccountNumber(TEST_ACCOUNTS.FAILED);
                                                setBankCode('057');
                                                resolveAccount(TEST_ACCOUNTS.FAILED, '057');
                                            }}
                                        >
                                            Use this account
                                        </button>
                                    </div>
                                    <div className="p-2 bg-white rounded text-sm">
                                        <div className="font-medium text-green-700">Transfer Test: {TEST_ACCOUNTS.TRANSFER}</div>
                                        <button
                                            className="text-xs text-blue-600 hover:underline"
                                            onClick={() => {
                                                setAccountNumber(TEST_ACCOUNTS.TRANSFER);
                                                setBankCode('057');
                                                resolveAccount(TEST_ACCOUNTS.TRANSFER, '057');
                                            }}
                                        >
                                            Use this account
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Quick Stats */}
                            <div className="mb-6 bg-white shadow-md rounded-xl p-6">
                                <h6 className="text-sm text-gray-600 font-semibold mb-3">Quick Stats</h6>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="p-3 bg-blue-50 rounded-lg text-center">
                                        <div className="text-lg font-bold text-blue-600">{transactions.filter(t => t.type === 'CREDIT').length}</div>
                                        <div className="text-sm text-blue-600 font-medium">Credit Transactions</div>
                                    </div>
                                    <div className="p-3 bg-blue-50 rounded-lg text-center">
                                        <div className="text-lg font-bold text-blue-600">{transactions.filter(t => t.type === 'DEBIT').length}</div>
                                        <div className="text-sm text-blue-600 font-medium">Debit Transactions</div>
                                    </div>
                                </div>
                            </div>

                            {/* Recent Activity */}
                            <div className="mb-6 bg-white shadow-md rounded-xl p-6">
                                <h6 className="text-sm text-gray-600 font-semibold mb-3">Recent Activity</h6>
                                <div>
                                    {transactions.slice(0, 5).map((t) => (
                                        <div key={t.id} className="flex justify-between items-center py-2 border-b border-gray-200 last:border-b-0">
                                            <div className="flex items-center">
                                                <div
                                                    className="w-2 h-2 rounded-full mr-3"
                                                    style={{ backgroundColor: t.type === "CREDIT" ? '#10b981' : '#ef4444' }}
                                                ></div>
                                                <div>
                                                    <div className="text-sm font-semibold text-gray-900 truncate max-w-[120px]">{t.description}</div>
                                                    <div className="text-xs text-gray-600">{formatDate(t.createdAt)}</div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className={`text-sm font-bold ${t.type === "CREDIT" ? "text-green-600" : "text-red-600"}`}>
                                                    {t.type === "CREDIT" ? "+" : "-"}{formatNaira(t.amount)}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Security Tips */}
                            <div className="bg-white shadow-md rounded-xl p-6">
                                <h6 className="text-sm text-gray-600 font-semibold mb-3">Security Tips</h6>
                                <div className="space-y-3">
                                    <div className="flex items-start">
                                        <div className="text-sm text-gray-700">Keep your wallet number secure and never share it with strangers</div>
                                    </div>
                                    <div className="flex items-start">
                                        <div className="text-sm text-gray-700">Use transfer feature for instant peer-to-peer payments</div>
                                    </div>
                                    <div className="flex items-start">
                                        <div className="text-sm text-gray-700">Monitor your transaction history regularly for security</div>
                                    </div>
                                    <div className="flex items-start">
                                        <div className="text-sm text-gray-700">Enable notifications to stay updated on all activities</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Fund Modal */}
            {showFund && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="bg-white shadow-xl rounded-xl max-w-md w-full mx-4 p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h5 className="text-lg font-bold text-gray-900">Fund Your Wallet</h5>
                            <button
                                className="p-1 text-gray-600 hover:text-gray-800"
                                onClick={() => setShowFund(false)}
                                disabled={isProcessing}
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-sm text-blue-600">
                                    <strong>Test Mode:</strong> This simulates Paystack payment processing. Use Paystack test cards for funding.
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Amount (NGN)</label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-600">₦</span>
                                    <input
                                        type="number"
                                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm"
                                        value={fundAmount}
                                        onChange={(e) => setFundAmount(e.target.value)}
                                        placeholder="Enter amount to fund"
                                        min="100"
                                        disabled={isProcessing}
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Minimum funding amount is ₦100</p>
                            </div>
                            <div className="flex gap-2 flex-wrap">
                                {[1000, 5000, 10000, 25000].map(amount => (
                                    <button
                                        key={amount}
                                        type="button"
                                        className="inline-flex items-center px-3 py-1.5 rounded-full border border-blue-600 text-blue-600 hover:bg-blue-50 text-sm disabled:opacity-50"
                                        onClick={() => setFundAmount(amount.toString())}
                                        disabled={isProcessing}
                                    >
                                        {formatNaira(amount)}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <button
                                className="inline-flex items-center px-4 py-2 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 text-sm disabled:opacity-50"
                                onClick={() => setShowFund(false)}
                                disabled={isProcessing}
                            >
                                Cancel
                            </button>
                            <button
                                className="inline-flex items-center px-4 py-2 rounded-full bg-blue-600 text-white hover:bg-blue-700 text-sm disabled:bg-gray-400 disabled:cursor-not-allowed"
                                onClick={handleFund}
                                disabled={!fundAmount || Number(fundAmount) < 100 || isProcessing}
                            >
                                {isProcessing ? 'Processing...' : 'Fund Wallet'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Withdraw Modal */}
            {showWithdraw && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="bg-white shadow-xl rounded-xl max-w-md w-full mx-4 p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h5 className="text-lg font-bold text-gray-900">Withdraw Funds</h5>
                            <button
                                className="p-1 text-gray-600 hover:text-gray-800"
                                onClick={() => {
                                    setShowWithdraw(false);
                                    clearWithdrawForm();
                                }}
                                disabled={isProcessing}
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-sm text-blue-600">
                                    <strong>Available Balance:</strong> {formatNaira(balance)}
                                </p>
                            </div>
                            <div className="p-3 bg-yellow-50 rounded-lg">
                                <p className="text-sm text-yellow-700">
                                    <strong>Test Accounts (Use Zenith Bank - 057):</strong><br />
                                    • {TEST_ACCOUNTS.SUCCESS} (success)<br />
                                    • {TEST_ACCOUNTS.PENDING} (pending)<br />
                                    • {TEST_ACCOUNTS.FAILED} (failed)<br />
                                    • {TEST_ACCOUNTS.TRANSFER} (transfer)<br />
                                    • {TEST_ACCOUNTS.LEGACY_SUCCESS} (success)
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Withdrawal Amount (NGN)</label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-600">₦</span>
                                    <input
                                        type="number"
                                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm"
                                        value={withdrawAmount}
                                        onChange={(e) => setWithdrawAmount(e.target.value)}
                                        placeholder="Enter withdrawal amount"
                                        min="100"
                                        max={balance}
                                        disabled={isProcessing}
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Minimum withdrawal amount is ₦100</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Bank</label>
                                <select
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm"
                                    value={bankCode}
                                    onChange={(e) => setBankCode(e.target.value)}
                                    disabled={isProcessing}
                                >
                                    <option value="">Select a bank</option>
                                    {Object.entries(PAYSTACK_BANKS).map(([code, name]) => (
                                        <option key={code} value={code}>{name} ({code})</option>
                                    ))}
                                </select>
                                {isTestMode && bankCode !== '057' && (
                                    <p className="text-xs text-red-600 mt-1">Please select Zenith Bank (057) for test mode.</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Account Number</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm"
                                        value={accountNumber}
                                        onChange={(e) => {
                                            const val = e.target.value.replace(/\D/g, '');
                                            setAccountNumber(val);
                                        }}
                                        onBlur={() => {
                                            if (bankCode && accountNumber.length === 10) {
                                                resolveAccount(accountNumber, bankCode);
                                            }
                                        }}
                                        placeholder="Enter 10-digit account number"
                                        maxLength={10}
                                        disabled={isProcessing}
                                    />
                                    <button
                                        className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm"
                                        onClick={() => {
                                            if (bankCode && accountNumber.length === 10) {
                                                resolveAccount(accountNumber, bankCode);
                                            } else {
                                                alert('Please enter a valid 10-digit account number and select a bank.');
                                            }
                                        }}
                                        disabled={isProcessing || isResolvingAccount || !bankCode || accountNumber.length !== 10}
                                    >
                                        Verify
                                    </button>
                                </div>
                                {isResolvingAccount && <p className="text-xs text-blue-600 mt-1">Verifying account...</p>}
                                {resolvedAccountName && (
                                    <p className="text-xs text-green-600 mt-1 flex items-center">
                                        <CheckCircle size={14} className="mr-1" />
                                        Account Name: {resolvedAccountName}
                                    </p>
                                )}
                            </div>
                            <div>
                                <button
                                    className="inline-flex items-center px-4 py-2 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 text-sm disabled:opacity-50"
                                    onClick={clearWithdrawForm}
                                    disabled={isProcessing}
                                >
                                    Clear Form
                                </button>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <button
                                className="inline-flex items-center px-4 py-2 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 text-sm disabled:opacity-50"
                                onClick={() => {
                                    setShowWithdraw(false);
                                    clearWithdrawForm();
                                }}
                                disabled={isProcessing}
                            >
                                Cancel
                            </button>
                            <button
                                className="inline-flex items-center px-4 py-2 rounded-full bg-blue-600 text-white hover:bg-blue-700 text-sm disabled:bg-gray-400 disabled:cursor-not-allowed"
                                onClick={handleWithdraw}
                                disabled={
                                    !withdrawAmount ||
                                    Number(withdrawAmount) < 100 ||
                                    Number(withdrawAmount) > balance ||
                                    !bankCode ||
                                    !accountNumber ||
                                    accountNumber.length !== 10 ||
                                    !resolvedAccountName ||
                                    isResolvingAccount ||
                                    isProcessing ||
                                    (isTestMode && bankCode !== '057')
                                }
                            >
                                {isProcessing ? 'Processing...' : 'Withdraw Funds'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Transfer Modal */}
            {showTransfer && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
                    <div className="bg-white shadow-xl rounded-xl max-w-md w-full mx-4 p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h5 className="text-lg font-bold text-gray-900">Transfer Funds</h5>
                            <button
                                className="p-1 text-gray-600 hover:text-gray-800"
                                onClick={() => setShowTransfer(false)}
                                disabled={isProcessing}
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div className="p-3 bg-blue-50 rounded-lg">
                                <p className="text-sm text-blue-600">
                                    <strong>Available Balance:</strong> {formatNaira(balance)}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Recipient Wallet Number</label>
                                <input
                                    type="text"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm"
                                    value={transferRecipient}
                                    onChange={(e) => setTransferRecipient(e.target.value.replace(/\D/g, ''))}
                                    placeholder="Enter 10-digit recipient wallet number"
                                    maxLength={10}
                                    disabled={isProcessing}
                                />
                                <p className="text-xs text-gray-500 mt-1">Enter the recipient's 10-digit wallet number</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Transfer Amount (NGN)</label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-600">₦</span>
                                    <input
                                        type="number"
                                        className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 text-sm"
                                        value={transferAmount}
                                        onChange={(e) => setTransferAmount(e.target.value)}
                                        placeholder="Enter transfer amount"
                                        min="100"
                                        max={balance}
                                        disabled={isProcessing}
                                    />
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Minimum transfer amount is ₦100</p>
                            </div>
                            <div className="flex gap-2 flex-wrap">
                                {[500, 1000, 2500, 5000].map(amount => (
                                    <button
                                        key={amount}
                                        type="button"
                                        className="inline-flex items-center px-3 py-1.5 rounded-full border border-blue-600 text-blue-600 hover:bg-blue-50 text-sm disabled:border-gray-400 disabled:text-gray-400 disabled:cursor-not-allowed"
                                        onClick={() => setTransferAmount(amount.toString())}
                                        disabled={amount > balance || isProcessing}
                                    >
                                        {formatNaira(amount)}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6">
                            <button
                                className="inline-flex items-center px-4 py-2 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 text-sm disabled:opacity-50"
                                onClick={() => setShowTransfer(false)}
                                disabled={isProcessing}
                            >
                                Cancel
                            </button>
                            <button
                                className="inline-flex items-center px-4 py-2 rounded-full bg-blue-600 text-white hover:bg-blue-700 text-sm disabled:bg-gray-400 disabled:cursor-not-allowed"
                                onClick={handleTransfer}
                                disabled={!transferAmount || !transferRecipient || Number(transferAmount) < 100 || Number(transferAmount) > balance || transferRecipient.length !== 10 || isProcessing}
                            >
                                {isProcessing ? 'Processing...' : 'Send Transfer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

