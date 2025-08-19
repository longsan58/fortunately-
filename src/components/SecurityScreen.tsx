import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import * as api from '../api/client';
import type { Device } from '../types';
import { ArrowLeft, ShieldCheck, Smartphone, Laptop, Loader, X, History } from './Icons';
import { format } from 'date-fns';

// Modal for changing password
const ChangePasswordModal = ({ onClose }: { onClose: () => void }) => {
    const { changePassword, isLoading } = useAuth();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setError("New passwords don't match.");
            return;
        }
        setError('');
        setSuccess('');
        try {
            await changePassword(currentPassword, newPassword);
            setSuccess('Password changed successfully!');
            setTimeout(onClose, 1500);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to change password.');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <form onSubmit={handleSubmit} className="bg-gray-800 rounded-lg w-full max-w-md shadow-2xl p-6 space-y-4 border border-gray-700" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold text-white">Change Password</h2>
                    <button type="button" onClick={onClose} className="p-2 hover:bg-gray-700 rounded-lg text-gray-400">
                        <X className="w-4 h-4" />
                    </button>
                </div>
                <input 
                    type="password" 
                    placeholder="Current Password" 
                    value={currentPassword} 
                    onChange={e => setCurrentPassword(e.target.value)} 
                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400" 
                    required 
                />
                <input 
                    type="password" 
                    placeholder="New Password" 
                    value={newPassword} 
                    onChange={e => setNewPassword(e.target.value)} 
                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400" 
                    required 
                />
                <input 
                    type="password" 
                    placeholder="Confirm New Password" 
                    value={confirmPassword} 
                    onChange={e => setConfirmPassword(e.target.value)} 
                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400" 
                    required 
                />
                {error && <p className="text-sm text-red-400 text-center">{error}</p>}
                {success && <p className="text-sm text-green-400 text-center">{success}</p>}
                <button 
                    type="submit" 
                    disabled={isLoading} 
                    className="w-full py-3 rounded-lg font-bold text-white bg-purple-600 hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center justify-center"
                >
                    {isLoading ? <Loader className="w-5 h-5 animate-spin" /> : 'Update Password'}
                </button>
            </form>
        </div>
    );
};

const SecurityScreen = () => {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [devices, setDevices] = useState<Device[]>([]);
    const [loadingDevices, setLoadingDevices] = useState(true);
    const [isPasswordModalOpen, setPasswordModalOpen] = useState(false);
    
    const fetchDevices = async () => {
        setLoadingDevices(true);
        try {
            // Mock devices data since we removed Firebase
        const userDevices = [
          {
            id: '1',
            type: 'desktop' as const,
            os: 'Windows 10',
            browser: 'Chrome',
            ip: '192.168.1.1',
            location: 'New York, US',
            lastSeen: new Date().toISOString(),
            isCurrent: true
          }
        ];
            setDevices(userDevices);
        } catch (error) {
            console.error("Failed to fetch devices:", error);
        } finally {
            setLoadingDevices(false);
        }
    };

    useEffect(() => {
        fetchDevices();
    }, []);

    const handleRevokeDevice = async (deviceId: string) => {
        if(confirm('Are you sure you want to revoke this device?')) {
            try {
                // Mock device revocation
            console.log('Revoking device:', deviceId);
                fetchDevices();
            } catch (error) {
                alert(error instanceof Error ? error.message : 'Failed to revoke device.');
            }
        }
    };

    if (!user) {
        return (
            <div className="flex items-center justify-center h-screen bg-gray-900">
                <Loader className="w-8 h-8 animate-spin text-purple-500" />
            </div>
        );
    }
    
    const securityItems = [
        { label: 'Login Password', action: () => setPasswordModalOpen(true), status: 'Set' },
        { label: 'Fund Password', action: () => {alert('Feature coming soon!')}, status: user.fundPassword ? 'Set' : 'Not Set' },
        { label: 'Two-Factor Authentication (2FA)', action: () => {alert('Feature coming soon!')}, status: user.twoFactorEnabled ? 'Enabled' : 'Disabled' },
    ];

    return (
        <div className="min-h-screen bg-gray-900 text-white pb-24 max-w-4xl mx-auto">
            {isPasswordModalOpen && <ChangePasswordModal onClose={() => setPasswordModalOpen(false)} />}
            
            {/* Header */}
            <div className="flex items-center gap-4 p-4 border-b border-gray-700 sticky top-0 bg-gray-900/80 backdrop-blur-sm z-10">
                <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-700 rounded-lg transition-colors -ml-2">
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <h1 className="text-xl font-semibold">Security Settings</h1>
            </div>

            <div className="p-4 space-y-6">
                {/* Security Actions */}
                <div className="bg-gray-800 border border-gray-700 rounded-lg">
                    <h2 className="text-lg font-semibold p-4 border-b border-gray-700 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-purple-400" /> Login Security
                    </h2>
                    <div className="divide-y divide-gray-700">
                        {securityItems.map(item => (
                            <button key={item.label} onClick={item.action} className="w-full flex items-center justify-between p-4 hover:bg-gray-700 transition-colors text-left">
                                <span className="font-medium text-white">{item.label}</span>
                                <span className="text-sm text-gray-400">{item.status}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Device Management */}
                <div className="bg-gray-800 border border-gray-700 rounded-lg">
                     <h2 className="text-lg font-semibold p-4 border-b border-gray-700 flex items-center gap-2">
                        <Smartphone className="w-5 h-5 text-purple-400" /> Device Management
                    </h2>
                    {loadingDevices ? (
                        <div className="p-4 text-center"><Loader className="w-6 h-6 animate-spin mx-auto text-purple-400"/></div>
                    ) : (
                        <div className="divide-y divide-gray-700">
                            {devices.map(device => (
                                <div key={device.id} className="p-4 flex items-center gap-4">
                                    {device.type === 'desktop' ? 
                                        <Laptop className="w-8 h-8 text-gray-400" /> : 
                                        <Smartphone className="w-8 h-8 text-gray-400" />
                                    }
                                    <div className="flex-grow">
                                        <p className="font-semibold text-white">{device.os} &middot; {device.browser}</p>
                                        <p className="text-sm text-gray-400">{device.ip} &middot; {device.location}</p>
                                        <p className="text-xs text-gray-500">Last seen: {format(new Date(device.lastSeen), 'PPp')}</p>
                                    </div>
                                    {device.isCurrent ? (
                                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-500/10 text-green-400">Current</span>
                                    ) : (
                                        <button onClick={() => handleRevokeDevice(device.id)} className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                                            Revoke
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Login History */}
                <div className="bg-gray-800 border border-gray-700 rounded-lg">
                     <h2 className="text-lg font-semibold p-4 border-b border-gray-700 flex items-center gap-2">
                        <History className="w-5 h-5 text-purple-400" /> Login History
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-700/50">
                                <tr>
                                    <th className="p-3 font-semibold text-white">Date</th>
                                    <th className="p-3 font-semibold text-white">IP Address</th>
                                    <th className="p-3 font-semibold text-white">Device</th>
                                </tr>
                            </thead>
                            <tbody>
                                {user.loginHistory && user.loginHistory.length > 0 ? (
                                    user.loginHistory.slice(0, 10).map((log, index) => (
                                         <tr key={index} className="border-b border-gray-700 last:border-0">
                                            <td className="p-3 text-white">{format(new Date(log.date), 'Pp')}</td>
                                            <td className="p-3 font-mono text-gray-300">{log.ip}</td>
                                            <td className="p-3 text-gray-400 truncate" style={{maxWidth: '200px'}} title={log.userAgent}>{log.userAgent}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={3} className="p-4 text-center text-gray-400">No login history available</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                 <div className="text-center">
                    <button onClick={logout} className="text-red-400 font-semibold hover:underline">
                        Log Out of All Devices
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SecurityScreen;
