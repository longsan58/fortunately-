import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Bell, Lock, Sun, Moon, CreditCard, Download, ArrowLeft, HelpCircle, Mail, Users, LogOut, Loader, Camera, ShieldCheck, CheckCircle2, Clock, XCircle, MailCheck, Wallet, Database, Copy, Check, Repeat, Handshake, Building2, LayoutGrid, Edit, Star } from './Icons';
import { useAuth } from '../contexts/AuthContext';
import type { User, Notification, KYCStatus, DepositNetwork } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import QRCode from "react-qr-code";

// --- Reusable Components ---

interface FormInputProps {
    id: string;
    label: string;
    type?: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder?: string;
    required?: boolean;
    disabled?: boolean;
    name?: string;
}
const FormInput: React.FC<FormInputProps> = ({ id, label, type = 'text', value, onChange, placeholder = '', required = true, disabled = false, name }) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-gray-400">{label}</label>
        <input type={type} id={id} name={name || id} value={value} onChange={onChange} placeholder={placeholder} required={required} disabled={disabled} className="mt-1 block w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50 disabled:bg-gray-700 text-white" />
    </div>
);

interface CountrySelectProps {
    id: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    name?: string;
}
const CountrySelect: React.FC<CountrySelectProps> = ({ id, value, onChange, name }) => {
    const countries = [ "United States", "Canada", "United Kingdom", "Germany", "France", "Japan", "Australia", "India", "Brazil" ];
    return (
        <div>
            <label htmlFor={id} className="block text-sm font-medium text-gray-400">Country</label>
            <select id={id} name={name || id} value={value} onChange={onChange} required className="mt-1 block w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white">
                <option value="">Select a country</option>
                {countries.map(country => <option key={country} value={country}>{country}</option>)}
            </select>
        </div>
    );
};

const KycStatusBadge = ({ status, onClick }: { status: KYCStatus; onClick?: () => void }) => {
    const statusInfo = {
        verified: { Icon: CheckCircle2, text: 'Verified', className: 'bg-green-500/10 text-green-400' },
        pending: { Icon: Clock, text: 'Pending Review', className: 'bg-yellow-500/10 text-yellow-400' },
        unverified: { Icon: ShieldCheck, text: 'Unverified', className: 'bg-gray-500/10 text-gray-400' },
        rejected: { Icon: XCircle, text: 'Rejected', className: 'bg-red-500/10 text-red-400' },
    }[status];
    const Tag = onClick ? 'button' : 'span';
    return <Tag onClick={onClick} className={`mt-2 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide ${statusInfo.className} ${onClick ? 'hover:opacity-80 transition-opacity' : ''}`}><statusInfo.Icon size={14} className="mr-1.5" />{statusInfo.text}</Tag>;
};

const MenuItem = ({ icon, label, onClick, badge, theme }: { icon: React.ReactNode; label: string; onClick: () => void; badge?: number; theme?: string }) => (
    <button onClick={onClick} className="w-full flex items-center justify-between p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors">
        <div className="flex items-center space-x-4">
            {icon}
            <span className="font-medium text-white">{label}</span>
        </div>
        <div className="flex items-center space-x-3">
            {badge != null && badge > 0 && (<span className="bg-purple-500 text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full">{badge}</span>)}
            {theme && <span className="text-sm text-gray-400 capitalize">{theme}</span>}
            <ChevronRight size={20} className="text-gray-400" />
        </div>
    </button>
);

const ViewContainer: React.FC<{ title: string; onBack: () => void; children: React.ReactNode; }> = ({ title, onBack, children }) => (
    <div className="animate-fade-in">
        <header className="flex items-center mb-6">
            <button onClick={onBack} className="p-2 mr-2 rounded-full hover:bg-gray-700"><ArrowLeft size={24} className="text-white" /></button>
            <h2 className="text-2xl font-bold text-white">{title}</h2>
        </header>
        {children}
    </div>
);

const EditProfileView = ({ user, onBack }: { user: User; onBack: () => void; }) => {
    const { updateProfileDetails, isLoading } = useAuth();
    const [formData, setFormData] = useState({
        name: user.name || '',
        mobileNumber: user.mobileNumber || '',
        dateOfBirth: user.dateOfBirth || '',
        country: user.country || '',
        address: user.address || ''
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        try {
            await updateProfileDetails({
                name: formData.name,
                fullName: formData.name,
                mobileNumber: formData.mobileNumber,
                dateOfBirth: formData.dateOfBirth,
                country: formData.country,
                address: formData.address,
            });
            setSuccess('Profile updated successfully!');
            setTimeout(onBack, 1500);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred.');
        }
    };

    return (
        <ViewContainer title="Edit Profile" onBack={onBack}>
            <form onSubmit={handleSubmit} className="space-y-4 p-4 bg-gray-800 rounded-lg">
                <FormInput id="name" label="Full Name" value={formData.name} onChange={handleChange} />
                <FormInput id="mobileNumber" label="Mobile Number" type="tel" value={formData.mobileNumber} onChange={handleChange} />
                <FormInput id="dateOfBirth" label="Date of Birth" type="date" value={formData.dateOfBirth} onChange={handleChange} />
                <CountrySelect id="country" value={formData.country} onChange={handleChange} />
                <FormInput id="address" label="Residential Address" value={formData.address} onChange={handleChange} />
                {error && <p className="text-sm text-red-400">{error}</p>}
                {success && <p className="text-sm text-green-400">{success}</p>}
                <button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50">
                    {isLoading ? <Loader className="animate-spin" /> : 'Save Changes'}
                </button>
            </form>
        </ViewContainer>
    );
};

const KycView = ({ user, onBack }: {user: User, onBack: () => void}) => {
    const { submitKyc, isLoading } = useAuth();
    const [formData, setFormData] = useState({ fullName: user.fullName || user.name || '', dateOfBirth: user.dateOfBirth || '', country: user.country || '', address: user.address || '' });
    const [idFront, setIdFront] = useState<File | null>(null);
    const [idBack, setIdBack] = useState<File | null>(null);
    const [error, setError] = useState('');
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: React.Dispatch<React.SetStateAction<File | null>>) => { const file = e.target.files?.[0]; if (file && file.type.startsWith('image/')) { setter(file); } else { e.target.value = ''; setter(null); alert("Please select a valid image file."); }};
    const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); setError(''); if (!idFront || !idBack) { setError('Please upload images of the front and back of your ID.'); return; } try { await submitKyc({ ...formData, idFront, idBack }); onBack(); } catch (err) { setError(err instanceof Error ? err.message : 'An error occurred.'); }};
    if (user.kycStatus === 'verified') return <ViewContainer title="Identity Verification" onBack={onBack}><div className="text-center p-8 bg-gray-800 rounded-lg"><CheckCircle2 size={64} className="mx-auto text-green-400" /><h3 className="mt-4 text-xl font-bold text-white">You're Verified!</h3><p className="mt-2 text-gray-400">Your identity has been successfully verified.</p></div></ViewContainer>;
    if (user.kycStatus === 'pending') return <ViewContainer title="Identity Verification" onBack={onBack}><div className="text-center p-8 bg-gray-800 rounded-lg"><Clock size={64} className="mx-auto text-yellow-400" /><h3 className="mt-4 text-xl font-bold text-white">Verification Pending</h3><p className="mt-2 text-gray-400">Your documents are under review. This usually takes 1-3 business days.</p></div></ViewContainer>;
    return <ViewContainer title="Identity Verification" onBack={onBack}><form onSubmit={handleSubmit} className="space-y-4 p-4 bg-gray-800 rounded-lg"><p className="text-sm text-gray-400">Please provide your legal information.</p>{user.kycStatus === 'rejected' && (<div className="p-3 bg-red-500/10 text-red-400 rounded-lg">Your previous submission was rejected.</div>)}<FormInput id="fullName" label="Full Legal Name" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} /><FormInput id="dateOfBirth" label="Date of Birth" type="date" value={formData.dateOfBirth} onChange={e => setFormData({...formData, dateOfBirth: e.target.value})} /><CountrySelect id="country" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} /><FormInput id="address" label="Residential Address" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} /><div><label className="block text-sm font-medium text-gray-400">ID Front</label><input type="file" accept="image/*" onChange={e => handleFileChange(e, setIdFront)} className="mt-1 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-500/10 file:text-purple-400 hover:file:bg-purple-500/20 w-full text-gray-400" /></div><div><label className="block text-sm font-medium text-gray-400">ID Back</label><input type="file" accept="image/*" onChange={e => handleFileChange(e, setIdBack)} className="mt-1 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-500/10 file:text-purple-400 hover:file:bg-purple-500/20 w-full text-gray-400" /></div>{error && <p className="text-sm text-red-400">{error}</p>}<button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50">{isLoading ? <Loader className="animate-spin" /> : 'Submit for Verification'}</button></form></ViewContainer>;
};

const DepositView = ({ onBack }: { onBack: () => void }) => {
    const { deposit, isLoading } = useAuth();
    const [network, setNetwork] = useState<DepositNetwork>('TRC20');
    const [amount, setAmount] = useState('');
    const [txProof, setTxProof] = useState<File | null>(null);
    const [txProofPreview, setTxProofPreview] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isCopied, setIsCopied] = useState(false);
    const networks = { 'TRC20': { name: 'TRC20 (USDT)', address: 'TQjXg7Yt2Zk5p2eJ1wE9aXvCqR6bS3nK9s', asset: 'USDT' }, 'ERC20': { name: 'ERC20 (USDT)', address: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e', asset: 'USDT' }, 'BTC': { name: 'Bitcoin', address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', asset: 'BTC' } } as const;
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (file && file.type.startsWith('image/')) { setTxProof(file); setTxProofPreview(URL.createObjectURL(file)); } else { if(file) alert("Please select a valid image file."); e.target.value = ''; setTxProof(null); setTxProofPreview(null); }};
    const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); setError(''); setSuccess(''); if (!amount || parseFloat(amount) <= 0) { setError('Please enter a valid amount.'); return; } if (!txProof) { setError('Please upload a transaction proof screenshot.'); return; } try { await deposit({ asset: networks[network].asset, amount: parseFloat(amount), network: network, senderAddress: 'USER-ADDRESS-PLACEHOLDER', transactionId: 'TX-ID-PLACEHOLDER', screenshot: txProof }); setSuccess('Your deposit is being reviewed and will be credited shortly.'); setAmount(''); setTxProof(null); setTxProofPreview(null); (e.target as HTMLFormElement).reset(); } catch (err) { setError(err instanceof Error ? err.message : 'Deposit submission failed.'); }};

    const handleCopy = () => {
        navigator.clipboard.writeText(networks[network].address);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    return <ViewContainer title="Deposit Funds" onBack={onBack}><div className="space-y-6 p-4 bg-gray-800 rounded-lg"><div><label className="block text-sm font-medium text-gray-400">Select Network</label><div className="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-gray-700 p-1">{Object.keys(networks).map((net) => (<button key={net} onClick={() => setNetwork(net as DepositNetwork)} className={`px-3 py-2 text-sm font-semibold rounded-md transition-colors ${network === net ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-400 hover:bg-gray-800/50'}`}>{networks[net as DepositNetwork].name}</button>))}</div></div><div className="bg-gray-700 p-4 rounded-lg text-center"><QRCode value={networks[network].address} size={144} className="mx-auto rounded-lg mb-4 bg-white p-2" /><p className="text-xs text-gray-400 mb-1">Send only {networks[network].asset} to this address.</p><p className="text-sm font-mono break-all text-white">{networks[network].address}</p><button onClick={handleCopy} className="mt-2 text-sm font-semibold text-purple-400 hover:underline inline-flex items-center gap-2">{isCopied ? <><Check className="w-4 h-4 text-green-400" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy Address</>}</button></div><form onSubmit={handleSubmit} className="space-y-4"><FormInput id="amount" label={`Amount (${networks[network].asset})`} type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" /><div><label className="block text-sm font-medium text-gray-400">Transaction Proof</label><p className="text-xs text-gray-400 mb-2">Upload a screenshot of your transaction confirmation.</p><input type="file" accept="image/*" onChange={handleFileChange} className="mt-1 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-500/10 file:text-purple-400 hover:file:bg-purple-500/20 w-full text-gray-400" />{txProofPreview && (<div className="mt-4"><img src={txProofPreview} alt="Transaction proof preview" className="rounded-lg max-h-48 w-auto mx-auto border border-gray-600"/></div>)}</div>{error && <p className="text-sm text-red-400">{error}</p>}{success && <p className="text-sm text-green-400">{success}</p>}<button type="submit" disabled={isLoading || success !== ''} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50">{isLoading ? <Loader className="animate-spin" /> : (success ? 'Submitted' : 'Submit Deposit')}</button></form></div></ViewContainer>;
};

const WithdrawView = ({ onBack, user }: { onBack: () => void, user: User }) => {
    const { withdraw, isLoading } = useAuth();
    const [formData, setFormData] = useState({ amount: '', address: '', asset: 'USDT', fundPassword: '' });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault(); setError(''); setSuccess('');
        if (!formData.amount || parseFloat(formData.amount) <= 0) { setError('Please enter a valid amount.'); return; }
        if (parseFloat(formData.amount) > (user.portfolio?.assets?.USDT?.amount || 0)) { setError('Insufficient USDT balance.'); return; }
        if (!formData.address) { setError('Please enter a withdrawal address.'); return; }
        try {
            await withdraw({ amount: parseFloat(formData.amount), asset: formData.asset, address: formData.address, fundPassword: formData.fundPassword });
            setSuccess('Your withdrawal request has been submitted and is being processed.'); setFormData({ amount: '', address: '', asset: 'USDT', fundPassword: '' });
        } catch (err) { setError(err instanceof Error ? err.message : 'Withdrawal failed.'); }
    };
    
    if (user.kycStatus !== 'verified') return <ViewContainer title="Withdraw Funds" onBack={onBack}><div className="p-4 bg-yellow-500/10 rounded-lg text-yellow-400 flex items-center gap-2"><ShieldCheck className="inline" /> Please verify your identity before making a withdrawal.</div></ViewContainer>;
    
    return (
        <ViewContainer title="Withdraw Funds" onBack={onBack}>
            <form onSubmit={handleSubmit} className="space-y-4 p-4 bg-gray-800 rounded-lg">
                <FormInput id="amount" label={`Amount (Available: ${(user.portfolio?.assets?.USDT?.amount || 0).toFixed(2)} USDT)`} type="number" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} placeholder="0.00" disabled={isLoading || !!success} />
                <FormInput id="address" label="Withdrawal Address (USDT)" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} placeholder="Enter TRC20 or ERC20 USDT address" disabled={isLoading || !!success} />
                {error && <p className="text-sm text-red-400">{error}</p>}
                {success && <p className="text-sm text-green-400">{success}</p>}
                <button type="submit" disabled={isLoading || !!success} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50">
                    {isLoading ? <Loader className="animate-spin" /> : (success ? 'Submitted' : 'Submit Withdrawal')}
                </button>
            </form>
        </ViewContainer>
    );
};

const NotificationsView = ({ user, onBack }: { user: User; onBack: () => void; }) => {
    const { markAllNotificationsAsRead, markNotificationAsRead, isLoading } = useAuth();
    const handleMarkAllRead = async () => { if (user.notifications?.some(n => !n.read)) { await markAllNotificationsAsRead(); }};
    const handleMarkOneRead = (notificationId: string) => { const notification = user.notifications?.find(n => n.id === notificationId); if (notification && !notification.read) { markNotificationAsRead(notificationId); }};
    const sortedNotifications = [...(user.notifications || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const notificationIcons = { transaction: <Repeat size={24} className="text-blue-400" />, security: <ShieldCheck size={24} className="text-yellow-400" />, system: <Bell size={24} className="text-purple-400" /> };
    return <ViewContainer title="Notifications" onBack={onBack}><div className="mb-4 flex justify-end"><button onClick={handleMarkAllRead} disabled={isLoading || !user.notifications?.some(n => !n.read)} className="flex items-center px-3 py-1.5 bg-purple-500/10 text-purple-400 rounded-md text-sm font-semibold disabled:opacity-50"><MailCheck size={16} className="mr-2"/>Mark all as read</button></div><div className="space-y-3">{sortedNotifications.length > 0 ? (sortedNotifications.map(notification => (<div key={notification.id} onClick={() => handleMarkOneRead(notification.id)} className={`relative p-4 bg-gray-800 rounded-lg flex items-start space-x-4 border transition-colors ${!notification.read ? 'border-purple-500/50 cursor-pointer' : 'border-gray-700'}`}><div className="flex-shrink-0 pt-1">{notificationIcons[notification.type as keyof typeof notificationIcons]}</div><div><p className={`font-bold ${!notification.read ? 'text-white' : 'text-gray-400'}`}>{notification.title}</p><p className={`text-sm mt-1 ${!notification.read ? 'text-white' : 'text-gray-400'}`}>{notification.message}</p><p className="text-xs text-gray-500 mt-2">{new Date(notification.date).toLocaleString()}</p></div></div>))) : (<div className="text-center p-8 bg-gray-800 rounded-lg"><Bell size={48} className="mx-auto text-gray-400" /><h3 className="mt-4 text-xl font-bold text-white">You're all caught up!</h3></div>)}</div></ViewContainer>;
};

const PartnersView = ({ onBack }: { onBack: () => void }) => (
    <ViewContainer title="Our Partners" onBack={onBack}>
        <div className="p-4 bg-gray-800 rounded-lg space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-white">Fostering a Healthy Ecosystem</h3>
                <p className="mt-2 text-sm text-gray-400 leading-relaxed">
                    The Bitcoin network is growing at an impressive rate and CryptoTrader is forming new and lasting partnerships within the industry. Here are some companies we are working with who are fostering a healthy ecosystem.
                </p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {['CryptoSecure', 'ChainAnalytics', 'DeFi Ventures', 'NFT Innovate', 'BlockStrem', 'Tokenize Inc.'].map(partner => (
                    <div key={partner} className="bg-gray-700 p-4 rounded-lg flex items-center justify-center h-24 border border-gray-600">
                        <span className="font-semibold text-gray-300 text-center">{partner}</span>
                    </div>
                ))}
            </div>
        </div>
    </ViewContainer>
);

const AboutView = ({ onBack }: { onBack: () => void }) => (
    <ViewContainer title="About CryptoTrader" onBack={onBack}>
        <div className="p-4 bg-gray-800 rounded-lg space-y-8">
            {/* Mission Statement */}
            <div className="text-center">
                <Building2 size={48} className="mx-auto text-purple-400 mb-4" />
                <h3 className="text-2xl font-bold text-white">Our Mission</h3>
                <p className="mt-2 text-gray-400 max-w-2xl mx-auto">
                    To democratize finance and make cryptocurrency trading accessible, secure, and rewarding for everyone, from beginners to seasoned professionals. We believe in empowering our users with powerful tools and unwavering support.
                </p>
            </div>

            {/* Why Choose Us */}
            <div>
                <h3 className="text-xl font-bold text-white text-center mb-6">Why Choose Us?</h3>
                <div className="grid md:grid-cols-3 gap-6 text-center">
                    <div className="bg-gray-700 p-6 rounded-lg">
                        <ShieldCheck size={32} className="mx-auto text-green-400 mb-3" />
                        <h4 className="font-semibold text-lg text-white">Robust Security</h4>
                        <p className="text-sm text-gray-400 mt-1">
                            We use high-tech security measures and strict practices to protect your data and funds, as traditional FDIC insurances don't apply to crypto.
                        </p>
                    </div>
                    <div className="bg-gray-700 p-6 rounded-lg">
                        <HelpCircle size={32} className="mx-auto text-purple-400 mb-3" />
                        <h4 className="font-semibold text-lg text-white">24/7 Support</h4>
                        <p className="text-sm text-gray-400 mt-1">
                            Our dedicated team is available around-the-clock. We understand beginners need assistance, and we're here to resolve your queries quickly.
                        </p>
                    </div>
                    <div className="bg-gray-700 p-6 rounded-lg">
                        <LayoutGrid size={32} className="mx-auto text-yellow-400 mb-3" />
                        <h4 className="font-semibold text-lg text-white">Intuitive Platform</h4>
                        <p className="text-sm text-gray-400 mt-1">
                            Instantly exchange cryptocurrencies on a simple, easy-to-use platform. Just register a trade order, and it will get executed instantly.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </ViewContainer>
);

const ReferralView = ({ user, onBack }: { user: User; onBack: () => void; }) => {
    const [isCopied, setIsCopied] = useState(false);
    const referralLink = `https://cryptotrader.pro/join?ref=${user.referralCode}`;

    const handleCopy = (textToCopy: string) => {
        if(!textToCopy) return;
        navigator.clipboard.writeText(textToCopy);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    const handleShare = () => {
        if (navigator.share) {
            navigator.share({
                title: 'Join CryptoTrader',
                text: 'Join me on CryptoTrader and start trading crypto!',
                url: referralLink,
            }).catch((err) => console.error("Could not share:", err));
        } else {
            handleCopy(referralLink);
            alert('Referral link copied to clipboard!');
        }
    };

    return (
        <ViewContainer title="Refer Friends" onBack={onBack}>
            <div className="p-4 bg-gray-800 rounded-lg space-y-6 text-center">
                <Handshake size={48} className="mx-auto text-purple-400" />
                <h3 className="text-xl font-bold text-white">Invite Friends, Earn Rewards</h3>
                <p className="text-gray-400">
                    Share your unique referral code. When friends sign up and trade, you'll earn points and bonuses.
                </p>

                <div className="bg-gray-700 p-4 rounded-lg">
                    <p className="text-sm text-gray-400 mb-1">Your Referral Code</p>
                    <div className="flex items-center justify-center gap-2 px-3 py-1.5">
                        <span className="font-mono font-semibold text-2xl text-purple-400">{user.referralCode || 'N/A'}</span>
                        <button onClick={() => handleCopy(user.referralCode || '')} className="text-gray-400 hover:text-purple-400 p-2">
                           {isCopied ? <Check size={16} className="text-green-400" /> : <Copy size={16} />}
                        </button>
                    </div>
                </div>

                <div className="flex justify-center">
                    <div className="bg-white p-4 rounded-lg border border-gray-600">
                        <QRCode value={referralLink} size={160} />
                    </div>
                </div>
                <p className="text-xs text-gray-400 -mt-4">Scan to share your referral link</p>

                <button
                    onClick={handleShare}
                    className="w-full bg-purple-600 text-white font-bold py-3 rounded-lg text-base hover:bg-purple-700 transition-colors flex items-center justify-center gap-2"
                >
                    <Users size={20}/>
                    Share My Link
                </button>
                
                <div className="flex justify-between items-center text-left pt-4 border-t border-gray-700">
                    <span className="font-semibold text-white">Your Referral Points</span>
                    <div className="flex items-center gap-2">
                        <Star size={20} className="text-yellow-400 fill-current" />
                        <span className="font-bold text-xl text-white">{user.accountPoints}</span>
                    </div>
                </div>

            </div>
        </ViewContainer>
    );
};

const ProfileView = ({ user, setView, onLogout }: { user: User, setView: (view: string) => void, onLogout: () => void }) => {
    const { theme, toggleTheme } = useTheme();
    const { isAdmin, updateUserPhoto, isLoading } = useAuth();
    const navigate = useNavigate();
    const unreadCount = user.notifications?.filter(n => !n.read).length || 0;
    const fileInputRef = useRef<HTMLInputElement>(null);
    const handlePhotoClick = () => fileInputRef.current?.click();
    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            try { await updateUserPhoto(file); } catch (error) { console.error("Failed to upload photo", error); }
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Profile Header */}
            <div className="flex items-center space-x-4">
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" style={{ display: 'none' }} disabled={isLoading} />
                <div className="relative group flex-shrink-0 cursor-pointer" onClick={handlePhotoClick}>
                    <img src={user.photoURL || `https://api.dicebear.com/8.x/initials/svg?seed=${user.name}`} alt="User" className="w-20 h-20 rounded-full border-4 border-gray-700 bg-gray-800 p-1 object-cover" />
                    <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        {isLoading ? <Loader size={24} className="animate-spin" /> : <Camera size={24} />}
                    </div>
                </div>
                <div className="flex-grow">
                    <h1 className="text-2xl font-bold text-white">{user.name}</h1>
                    <p className="text-xs text-gray-400 font-mono">UID: {user.uid}</p>
                    <KycStatusBadge status={user.kycStatus} onClick={() => setView('kyc')} />
                </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-3">
                <button onClick={() => navigate('/portfolio', { state: { view: 'deposit' } })} className="bg-gray-800 border border-gray-700 rounded-lg p-4 flex flex-col items-center justify-center gap-2 hover:bg-gray-700 transition-colors">
                    <CreditCard size={24} className="text-green-400"/>
                    <span className="font-semibold text-sm text-white">Deposit</span>
                </button>
                 <button onClick={() => navigate('/portfolio', { state: { view: 'withdraw' } })} className="bg-gray-800 border border-gray-700 rounded-lg p-4 flex flex-col items-center justify-center gap-2 hover:bg-gray-700 transition-colors">
                    <Download size={24} className="text-red-400"/>
                    <span className="font-semibold text-sm text-white">Withdraw</span>
                </button>
            </div>

            <div className="space-y-4">
                <h3 className="px-4 text-sm font-semibold text-gray-400">Account</h3>
                <div className="space-y-2">
                    <MenuItem icon={<Wallet size={20} className="text-gray-400" />} label="Wallet" onClick={() => navigate('/portfolio')} />
                    <MenuItem icon={<Edit size={20} className="text-gray-400" />} label="Edit Profile" onClick={() => setView('edit-profile')} />
                    <MenuItem icon={<ShieldCheck size={20} className="text-gray-400"/>} label="Identity Verification" onClick={() => setView('kyc')} />
                    <MenuItem icon={<Bell size={20} className="text-gray-400"/>} label="Notifications" onClick={() => setView('notifications')} badge={unreadCount} />
                    <MenuItem icon={<Lock size={20} className="text-gray-400"/>} label="Security Settings" onClick={() => navigate('/security')} />
                </div>
            </div>

            <div className="space-y-4">
                <h3 className="px-4 text-sm font-semibold text-gray-400">App Settings</h3>
                <div className="space-y-2">
                    <MenuItem icon={theme === 'dark' ? <Sun size={20} className="text-gray-400"/> : <Moon size={20} className="text-gray-400"/>} label="Theme" onClick={toggleTheme} theme={theme} />
                    <MenuItem icon={<Users size={20} className="text-gray-400"/>} label="Refer Friends" onClick={() => setView('referral')} />
                    <MenuItem icon={<Handshake size={20} className="text-gray-400"/>} label="Our Partners" onClick={() => setView('partners')} />
                    <MenuItem icon={<Building2 size={20} className="text-gray-400"/>} label="About CryptoTrader" onClick={() => setView('about')} />
                </div>
            </div>

            <div className="space-y-2">
                 {isAdmin && <MenuItem icon={<Database size={20} className="text-purple-400" />} label="Data Dashboard" onClick={() => alert('Admin dashboard coming soon!')} />}
                 <MenuItem icon={<LogOut size={20} className="text-red-400"/>} label="Log Out" onClick={onLogout} />
            </div>
        </div>
    );
};


const HistoryScreen = () => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [view, setView] = useState('main');

    useEffect(() => {
        if ((location.state as any)?.view) {
            setView((location.state as any).view);
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.state, navigate, location.pathname]);

    if (!user) {
        return (
            <div className="flex items-center justify-center h-screen bg-gray-900">
                <Loader className="w-8 h-8 animate-spin text-purple-500" />
            </div>
        );
    }

    const renderView = () => {
        switch (view) {
            case 'kyc': return <KycView user={user} onBack={() => setView('main')} />;
            case 'edit-profile': return <EditProfileView user={user} onBack={() => setView('main')} />;
            case 'deposit': return <DepositView onBack={() => setView('main')} />;
            case 'withdraw': return <WithdrawView user={user} onBack={() => setView('main')} />;
            case 'notifications': return <NotificationsView user={user} onBack={() => setView('main')} />;
            case 'partners': return <PartnersView onBack={() => setView('main')} />;
            case 'about': return <AboutView onBack={() => setView('main')} />;
            case 'referral': return <ReferralView user={user} onBack={() => setView('main')} />;
            case 'main':
            default: return <ProfileView user={user} setView={setView} onLogout={logout} />;
        }
    };

    return <div className="p-4 max-w-2xl mx-auto pb-24 bg-gray-900 min-h-screen">{renderView()}</div>;
};

export default HistoryScreen;
