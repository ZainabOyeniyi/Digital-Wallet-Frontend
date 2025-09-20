import React from 'react';
// import { Card } from '@/components/ui/card';
// import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
// import { Badge } from '@/components/ui/badge';
import { ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface Transaction {
    id: string;
    type: 'credit' | 'debit';
    category: 'transfer' | 'withdrawal' | 'funding';
    description: string;
    amount: string;
    timestamp: string;
    status: 'completed' | 'pending' | 'failed';
    reference?: string;
}

const RecentTransactions: React.FC = () => {
    // Mock data - replace with real data from your backend endpoint
    const transactions: Transaction[] = [
        {
            id: '1',
            type: 'credit',
            category: 'funding',
            description: 'Wallet funding from bank account',
            amount: '+$5,000.00',
            timestamp: '2 min ago',
            status: 'completed',
            reference: 'FND001234'
        },
        {
            id: '2',
            type: 'debit',
            category: 'transfer',
            description: 'Transfer to WAL987654321',
            amount: '-$1,250.00',
            timestamp: '1 hour ago',
            status: 'completed',
            reference: 'TRF001235'
        },
        {
            id: '3',
            type: 'credit',
            category: 'transfer',
            description: 'Received from WAL555444333',
            amount: '+$750.00',
            timestamp: '3 hours ago',
            status: 'completed',
            reference: 'TRF001236'
        },
        {
            id: '4',
            type: 'debit',
            category: 'withdrawal',
            description: 'Withdrawal to Chase Bank ****1234',
            amount: '-$2,000.00',
            timestamp: '1 day ago',
            status: 'pending',
            reference: 'WTH001237'
        },
        {
            id: '5',
            type: 'credit',
            category: 'funding',
            description: 'Wallet funding from Wells Fargo',
            amount: '+$3,500.00',
            timestamp: '2 days ago',
            status: 'completed',
            reference: 'FND001238'
        },
    ];

    const getTransactionIcon = (type: string, category: string) => {
        if (type === 'credit') {
            return <ArrowDownLeft className="text-success" size={16} />;
        } else {
            return <ArrowUpRight className="text-destructive" size={16} />;
        }
    };

    const getCategoryIcon = (category: string) => {
        switch (category) {
            case 'transfer':
                return '↔️';
            case 'withdrawal':
                return '💸';
            case 'funding':
                return '💰';
            default:
                return '💳';
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'completed':
                return 'bg-success/10 text-success';
            case 'pending':
                return 'bg-warning/10 text-warning';
            case 'failed':
                return 'bg-destructive/10 text-destructive';
            default:
                return 'bg-muted text-muted-foreground';
        }
    };

    return (
        // <Card 
        <div className="p-6">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-semibold text-foreground mb-1">Recent Transactions</h3>
                    <p className="text-sm text-muted-foreground">Your latest wallet activity</p>
                </div>
                <button className="text-sm text-primary hover:underline font-medium">
                    View all
                </button>
            </div>

            <div className="space-y-4">
                {transactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-smooth">
                        <div className="flex items-center gap-3">
                            <div className="relative">
                                {/* <Avatar className="w-10 h-10 bg-muted">
                  <AvatarFallback className="font-bold text-sm"> */}
                                {getCategoryIcon(transaction.category)}
                                {/* </AvatarFallback>
                </Avatar> */}
                                <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5 border border-border">
                                    {getTransactionIcon(transaction.type, transaction.category)}
                                </div>
                            </div>

                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium text-foreground capitalize">
                                        {transaction.category}
                                    </span>
                                    {/* <Badge variant="secondary" className={`text-xs ${getStatusColor(transaction.status)}`}> */}
                                    {transaction.status}
                                    {/* </Badge> */}
                                </div>
                                <p className="text-sm text-muted-foreground mb-1">{transaction.description}</p>
                                <p className="text-xs text-muted-foreground">
                                    {transaction.timestamp} • Ref: {transaction.reference}
                                </p>
                            </div>
                        </div>

                        <div className="text-right">
                            <p className={`font-semibold ${transaction.type === 'credit'
                                    ? 'text-success'
                                    : 'text-destructive'
                                }`}>
                                {transaction.amount}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default RecentTransactions;