import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import type { User, Transaction, Trade, LoginHistory, KYCStatus, UserStatus, SharedIpInfo } from '../types.ts';
import { Loader, AlertCircle, ArrowLeft, Wallet, Repeat, Activity, CheckCircle, XCircle, PieChart as PieChartIcon, AlertTriangle } from '../components/Icons.tsx';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { format } from 'date-fns';

const StatCard = ({ title, value, icon }: { title: string; value: string | number; icon: React.ReactNode }) => (
    <div className="bg-card border border-border rounded-lg p-4 flex items-center gap-4">
        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">{icon}</div>
        <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
        </div>
    </div>
);

const DataTable = ({ title, headers, data, renderRow }: { title: string, headers: string[], data: any[], renderRow: (item: any, index: number) => React.ReactNode }) => (
    <div className="bg-card border border-border rounded-lg">
        <h3 className="text-lg font-semibold p-4">{title}</h3>
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                <thead className="bg-secondary">
                    <tr>
                        {headers.map(header => <th key={header} className="p-3 font-semibold">{header}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {data.length > 0 ? data.map(renderRow) : (
                        <tr><td colSpan={headers.length} className="p-4 text-center text-muted-foreground">No data available.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    </div>
);

const UserDetail = () => {
    const { userId } = useParams<{ userId: string }>();
    const { isAdmin } = useAuth();
    const navigate = useNavigate();

    const allUsers = useQuery(api.admin.getAllUsers);
    const allTransactions = useQuery(api.admin.getAllTransactions);
    const allTrades = useQuery(api.admin.getAllTrades);
    const sharedIps = useQuery(api.admin.getSharedIps);

    const loading = allUsers === undefined || allTransactions === undefined || allTrades === undefined || sharedIps === undefined;

    const { user, transactions, trades } = useMemo(() => {
        if (loading || !allUsers || !allTransactions || !allTrades) {
            return { user: null, transactions: [], trades: [] };
        }
        const targetUser = allUsers.find(u => u.uid === userId);
        return {
            user: targetUser,
            transactions: allTransactions.filter(t => t.userId === userId),
            trades: allTrades.filter(t => t.userId === userId)
        };
    }, [loading, allUsers, allTransactions, allTrades, userId]);

    const transactionTypeData = useMemo(() => {
        if (!transactions) return [];
        const types = transactions.reduce((acc, tx) => {
            acc[tx.type] = (acc[tx.type] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(types).map(([name, value]) => ({ name, value }));
    }, [transactions]);

    const tradeWinLossData = useMemo(() => {
        if (!trades) return [{ name: 'Wins', value: 0 }, { name: 'Losses', value: 0 }];
        const wins = trades.filter(t => t.status === 'Win').length;
        const losses = trades.filter(t => t.status === 'Loss').length;
        return [{ name: 'Wins', value: wins }, { name: 'Losses', value: losses }];
    }, [trades]);

    const winRate = trades && trades.length > 0 ? ((tradeWinLossData[0].value / trades.length) * 100).toFixed(1) + '%' : 'N/A';

    const PIE_COLORS = {
        'Deposit': 'hsl(var(--success))',
        'Withdrawal': 'hsl(var(--destructive))',
        'Trade': 'hsl(var(--primary))'
    };

    const statusColors: Record<UserStatus, string> = {
        active: 'text-success',
        suspended: 'text-warning',
        banned: 'text-destructive'
    };
    
    const kycStatusColors: Record<KYCStatus, string> = {
        verified: 'text-success',
        pending: 'text-yellow-500',
        unverified: 'text-muted-foreground',
        rejected: 'text-destructive',
    };

    if (!isAdmin) return (
        <div className="flex flex-col items-center justify-center h-screen text-center p-4">
            <AlertCircle className="w-12 h-12 text-destructive mb-4" />
            <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
            <p className="text-muted-foreground">You don't have permission to view this page.</p>
            <button onClick={() => navigate('/')} className="mt-6 bg-primary text-primary-foreground font-bold py-2 px-6 rounded-lg">Back to Home</button>
        </div>
    );

    if (loading) return <div className="flex items-center justify-center h-screen"><Loader className="w-10 h-10 animate-spin text-primary" /></div>;
    if (!user) return (
        <div className="flex flex-col items-center justify-center h-screen text-center p-4">
            <AlertCircle className="w-12 h-12 text-destructive mb-4" />
            <h2 className="text-2xl font-bold mb-2">User Not Found</h2>
            <p className="text-muted-foreground">Could not find data for the specified user.</p>
            <button onClick={() => navigate('/dashboard')} className="mt-6 bg-primary text-primary-foreground font-bold py-2 px-6 rounded-lg">Back to Dashboard</button>
        </div>
    );

    return (
        <div className="min-h-screen bg-background text-foreground pb-24 max-w-7xl mx-auto">
            <div className="flex items-center gap-4 p-4 border-b border-border sticky top-0 bg-background/80 backdrop-blur-sm z-10">
                <button onClick={() => navigate(-1)} className="p-2 hover:bg-secondary rounded-lg transition-colors -ml-2"><ArrowLeft className="w-5 h-5" /></button>
                <h1 className="text-xl font-semibold">User Detail: {user.name}</h1>
            </div>

            <div className="p-4 space-y-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard title="Account Balance" value={`$${user.portfolio.balance.toFixed(2)}`} icon={<Wallet size={24} />} />
                    <StatCard title="Total Transactions" value={transactions.length} icon={<Repeat size={24} />} />
                    <StatCard title="Total Trades" value={trades.length} icon={<Activity size={24} />} />
                    <StatCard title="Trade Win Rate" value={winRate} icon={<PieChartIcon size={24} />} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-card border border-border rounded-lg p-4">
                            <h3 className="text-lg font-semibold mb-4">User Info</h3>
                            <div className="space-y-2 text-sm">
                                <p><strong>UID:</strong> <span className="text-muted-foreground font-mono">{user.uid}</span></p>
                                <p><strong>Email:</strong> <span className="text-muted-foreground">{user.email}</span></p>
                                <p><strong>Status:</strong> <span className={`font-semibold capitalize ${statusColors[user.status || 'active']}`}>{user.status || 'active'}</span></p>
                                <p><strong>KYC:</strong> <span className={`font-semibold capitalize ${kycStatusColors[user.kycStatus || 'unverified']}`}>{user.kycStatus || 'unverified'}</span></p>
                                <p><strong>Admin:</strong> {user.isAdmin ? <CheckCircle className="inline text-success"/> : <XCircle className="inline text-muted-foreground"/>}</p>
                                <p><strong>Joined:</strong> <span className="text-muted-foreground">{user.loginHistory && user.loginHistory.length > 0 ? format(new Date(user.loginHistory[user.loginHistory.length-1].date), 'PP') : 'N/A'}</span></p>
                            </div>
                        </div>
                        <div className="bg-card border border-border rounded-lg p-4">
                            <h2 className="text-lg font-semibold mb-4">Transaction Types</h2>
                            <ResponsiveContainer width="100%" height={200}>
                                <PieChart>
                                    <Pie data={transactionTypeData} cx="50%" cy="50%" labelLine={false} outerRadius={80} fill="#8884d8" dataKey="value" nameKey="name">
                                        {transactionTypeData.map((entry, index) => <Cell key={`cell-${index}`} fill={PIE_COLORS[entry.name as keyof typeof PIE_COLORS] || '#8884d8'} />)}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))' }}/>
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                    <div className="lg:col-span-2 space-y-6">
                        <DataTable title="Transaction History" headers={['Type', 'Amount', 'Details', 'Date']} data={transactions}
                            renderRow={(tx: Transaction) => (
                                <tr key={tx.id} className="border-b border-border last:border-0">
                                    <td className="p-3 font-medium">{tx.type}</td>
                                    <td className={`p-3 font-semibold ${tx.amount >= 0 ? 'text-success' : 'text-destructive'}`}>${tx.amount.toFixed(2)}</td>
                                    <td className="p-3">{tx.details}</td>
                                    <td className="p-3 text-muted-foreground">{tx.date ? format(new Date(tx.date), 'Pp') : 'N/A'}</td>
                                </tr>
                            )}
                        />
                         <DataTable title="Trade History" headers={['Pair', 'Stake', 'P/L', 'Status', 'End Time']} data={trades}
                            renderRow={(t: Trade) => (
                                <tr key={t.id} className="border-b border-border last:border-0">
                                    <td className="p-3 font-medium">{t.pair}</td>
                                    <td className="p-3">${(t.stake || 0).toFixed(2)}</td>
                                    <td className={`p-3 font-semibold ${(t.pnl || 0) >= 0 ? 'text-success' : 'text-destructive'}`}>{(t.pnl || 0) >= 0 ? '+' : ''}${Math.abs(t.pnl || 0).toFixed(2)}</td>
                                    <td className="p-3">{t.status === 'Win' ? <CheckCircle className="text-success"/> : <XCircle className="text-destructive"/>}</td>
                                    <td className="p-3 text-muted-foreground">{t.endTime ? format(new Date(t.endTime), 'Pp') : 'N/A'}</td>
                                </tr>
                            )}
                        />
                         <DataTable title="Login History" headers={['Date', 'IP Address', 'Device']} data={user.loginHistory || []}
                            renderRow={(h: LoginHistory) => {
                                const sharedIpInfo = sharedIps?.find(info => info.ipAddress === h.ip);
                                const isShared = !!sharedIpInfo;
                                const sharedWith = sharedIpInfo?.userNames.filter(name => name !== user.name).join(', ') || '';
                        
                                return (
                                    <tr key={h.date} className="border-b border-border last:border-0">
                                        <td className="p-3">{format(new Date(h.date), 'Pp')}</td>
                                        <td className="p-3 font-mono flex items-center gap-2">
                                            {h.ip}
                                            {isShared && (
                                                <div className="relative group">
                                                    <AlertTriangle className="w-4 h-4 text-warning cursor-pointer" />
                                                    <div className="absolute bottom-full mb-2 w-max max-w-xs p-2 bg-gray-900 text-white text-xs rounded-md opacity-0 group-hover:opacity-100 transition-opacity z-10 hidden md:block">
                                                        Shared with: {sharedWith}
                                                    </div>
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-3 text-muted-foreground truncate" style={{maxWidth: '200px'}} title={h.userAgent}>{h.userAgent}</td>
                                    </tr>
                                );
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UserDetail;
