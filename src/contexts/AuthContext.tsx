import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { User, Trade, WithdrawalData, DepositData } from '../types';

interface AuthContextType {
  user: User | null;
  isLoggedIn: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  isAuthLoading: boolean;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string, additionalData: { dateOfBirth: string, country: string, address: string, mobileNumber: string, referralCode?: string }) => Promise<void>;
  logout: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  setFundPassword: (loginPassword: string, fundPassword: string) => Promise<void>;
  toggle2FA: (loginPassword: string, code?: string) => Promise<void>;
  completeTrade: (tradeResult: Omit<Trade, 'id' | 'endTime' | 'status'> & { pnl: number, exitPrice: number }) => Promise<void>;
  deposit: (details: DepositData) => Promise<void>;
  withdraw: (details: WithdrawalData) => Promise<void>;
  updateUserPhoto: (photo: File) => Promise<void>;
  updateProfileDetails: (details: Partial<User>) => Promise<void>;
  submitKyc: (kycData: { fullName: string; dateOfBirth: string; country: string; address: string; idFront: File; idBack: File; }) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  markNotificationAsRead: (notificationId: string) => Promise<void>;
  updateUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // Convex Auth hooks
  const { signIn, signOut } = useAuthActions();
  const convexUser = useQuery(api.auth.loggedInUser);
  
  // Convex queries and mutations
  const userProfile = useQuery(api.users.getUserProfile, convexUser ? { userId: convexUser._id } : "skip");
  const userBalance = useQuery(api.crypto.getUserBalance, convexUser ? {} : "skip");
  const userPortfolio = useQuery(api.crypto.getUserPortfolio, convexUser ? {} : "skip");
  const userNotifications = useQuery(api.notifications.getUserNotifications, convexUser ? {} : "skip");
  
  const performPostSignUpActions = useMutation(api.users.performPostSignUpActions);
  const recordLogin = useMutation(api.users.recordLogin);
  const updateProfileDetails = useMutation(api.users.updateProfileDetails);
  const executeTrade = useMutation(api.crypto.executeTrade);
  const createDeposit = useMutation(api.deposits.createDeposit);
  const createWithdrawal = useMutation(api.deposits.createWithdrawal);
  const markAllNotificationsAsReadMutation = useMutation(api.notifications.markAllNotificationsAsRead);
  const markNotificationAsReadMutation = useMutation(api.notifications.markNotificationAsRead);

  // Convert Convex user data to our User type
  const user: User | null = convexUser && userProfile ? {
    uid: convexUser._id,
    name: convexUser.name || '',
    email: convexUser.email || '',
    photoURL: convexUser.image || '',
    isAdmin: userProfile.isAdmin || false,
    fullName: userProfile.fullName || convexUser.name || '',
    mobileNumber: userProfile.mobileNumber || '',
    dateOfBirth: userProfile.dateOfBirth || '',
    country: userProfile.country || '',
    address: userProfile.address || '',
    referralCode: `REF${convexUser._id.slice(-6).toUpperCase()}`,
    kycStatus: userProfile.kycStatus || 'unverified',
    status: userProfile.status || 'active',
    loginHistory: userProfile.loginHistory?.map(h => ({
      date: new Date(h.date).toISOString(),
      ip: h.ip,
      userAgent: h.userAgent
    })) || [],
    hasFundPassword: false, // TODO: Implement fund password
    has2FA: false, // TODO: Implement 2FA
    twoFactorEnabled: false,
    notifications: userNotifications?.map(n => ({
      id: n._id,
      type: n.type,
      title: n.title,
      message: n.message,
      date: new Date(n.createdAt).toISOString(),
      read: n.read
    })) || [],
    accountPoints: 0, // TODO: Implement points system
    portfolio: {
      balance: userBalance || 0,
      assets: userPortfolio ? userPortfolio.reduce((acc: any, item: any) => {
        acc[item.symbol] = {
          amount: item.quantity,
          value: item.quantity * item.averagePrice
        };
        return acc;
      }, { USDT: { amount: userBalance || 0, value: userBalance || 0 } }) : { USDT: { amount: userBalance || 0, value: userBalance || 0 } }
    },
  } : null;

  const isLoggedIn = !!convexUser;
  const isAdmin = userProfile?.isAdmin || false;
  const token = null; // Convex handles tokens internally

  useEffect(() => {
    // Set auth loading to false once we have the initial auth state
    if (convexUser !== undefined) {
      setIsAuthLoading(false);
    }
  }, [convexUser]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append("flow", "signIn");
      formData.append("email", email);
      formData.append("password", password);
      
      await signIn("password", formData);
      
      // Record login for security tracking
      try {
        await recordLogin({
          userAgent: navigator.userAgent,
          ip: "unknown" // In a real app, you'd get this from the server
        });
      } catch (error) {
        console.warn("Failed to record login:", error);
      }
    } catch (error: any) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (
    name: string, 
    email: string, 
    password: string, 
    additionalData: { 
      dateOfBirth: string, 
      country: string, 
      address: string, 
      mobileNumber: string, 
      referralCode?: string 
    }
  ) => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append("flow", "signUp");
      formData.append("name", name);
      formData.append("email", email);
      formData.append("password", password);
      
      await signIn("password", formData);
      
      // Perform post-signup actions
      await performPostSignUpActions({
        name,
        mobileNumber: additionalData.mobileNumber,
        dateOfBirth: additionalData.dateOfBirth,
        country: additionalData.country,
        address: additionalData.address,
      });
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = useCallback(async () => {
    await signOut();
  }, [signOut]);

  const changePassword = async (currentPassword: string, newPassword: string) => {
    setIsLoading(true);
    try {
      // Note: Convex Auth doesn't have built-in password change functionality
      // This would need to be implemented as a custom mutation
      throw new Error("Password change functionality needs to be implemented with Convex Auth");
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const setFundPassword = async (loginPassword: string, fundPassword: string) => {
    setIsLoading(true);
    try {
      // TODO: Implement as Convex mutation
      throw new Error("Fund password functionality needs to be implemented");
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const toggle2FA = async (loginPassword: string, code?: string) => {
    setIsLoading(true);
    try {
      // TODO: Implement as Convex mutation
      throw new Error("2FA functionality needs to be implemented");
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const updateUserPhoto = async (photo: File) => {
    setIsLoading(true);
    try {
      // TODO: Use Convex file storage
      // 1. Generate upload URL
      // 2. Upload file
      // 3. Update user profile with file ID
      throw new Error("Photo upload functionality needs to be implemented with Convex storage");
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfileDetailsHandler = async (details: Partial<User>) => {
    setIsLoading(true);
    try {
      await updateProfileDetails({
        name: details.name,
        fullName: details.fullName || details.name,
        mobileNumber: details.mobileNumber,
        dateOfBirth: details.dateOfBirth,
        country: details.country,
        address: details.address,
      });
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const submitKyc = async (kycData: { 
    fullName: string; 
    dateOfBirth: string; 
    country: string; 
    address: string; 
    idFront: File; 
    idBack: File; 
  }) => {
    setIsLoading(true);
    try {
      // TODO: Implement KYC submission with Convex
      // 1. Upload ID documents to Convex storage
      // 2. Create KYC submission record
      // 3. Update user profile KYC status to 'pending'
      throw new Error("KYC functionality needs to be implemented");
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const deposit = async (details: DepositData) => {
    setIsLoading(true);
    try {
      await createDeposit({
        asset: details.asset,
        amount: details.amount,
        network: details.network,
        senderAddress: details.senderAddress,
        transactionId: details.transactionId,
      });
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const withdraw = async (details: WithdrawalData) => {
    setIsLoading(true);
    try {
      await createWithdrawal({
        asset: details.asset,
        amount: details.amount,
        address: details.address,
        fundPassword: details.fundPassword,
      });
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const markAllNotificationsAsRead = async () => {
    setIsLoading(true);
    try {
      await markAllNotificationsAsReadMutation({});
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const markNotificationAsRead = async (notificationId: string) => {
    try {
      // Find the notification in the user's notifications to get the proper Convex ID
      const notification = userNotifications?.find(n => n._id === notificationId);
      if (notification) {
        await markNotificationAsReadMutation({ notificationId: notification._id });
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const completeTrade = async (tradeResult: Omit<Trade, 'id' | 'endTime' | 'status'> & { pnl: number, exitPrice: number }) => {
    if (!user) return;
    setIsLoading(true);
    try {
      // Use existing Convex trade functionality
      await executeTrade({
        symbol: (tradeResult.pair || '').split('-')[0],
        type: tradeResult.direction === 'Buy' ? 'buy' : 'sell',
        quantity: (tradeResult.stake || 0) / tradeResult.exitPrice,
        price: tradeResult.exitPrice,
      });
    } catch (error) {
      console.error('Failed to complete trade:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const value = {
    user,
    isLoggedIn,
    isAdmin,
    isLoading,
    isAuthLoading,
    token,
    login,
    signup,
    logout,
    changePassword,
    setFundPassword,
    toggle2FA,
    completeTrade,
    deposit,
    withdraw,
    updateUserPhoto,
    updateProfileDetails: updateProfileDetailsHandler,
    submitKyc,
    markAllNotificationsAsRead,
    markNotificationAsRead,
    updateUser: () => {}, // Not needed with Convex reactive queries
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
