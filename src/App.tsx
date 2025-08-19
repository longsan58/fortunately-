import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { Toaster } from "sonner";

import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { ThemeProvider } from './contexts/ThemeContext.tsx';
import { TradingProvider } from './contexts/TradingContext.tsx';

import LoginScreen from './components/LoginScreen.tsx';
import HomeScreen from './components/HomeScreen.tsx';
import TradingScreen from './components/TradingScreen.tsx';
import MarketsScreen from './components/MarketsScreen.tsx';
import PortfolioScreen from './components/PortfolioScreen.tsx';
import HistoryScreen from './components/HistoryScreen.tsx';
import ProfileScreen from './components/ProfileScreen.tsx';
import SecurityScreen from './components/SecurityScreen.tsx';
import UserDetail from './components/UserDetail.tsx';
import BottomNavBar from './components/BottomNavBar';

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL!);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoggedIn, isAuthLoading } = useAuth();
  
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  return isLoggedIn ? <>{children}</> : <Navigate to="/login" replace />;
};

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoggedIn, isAuthLoading } = useAuth();
  
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  return !isLoggedIn ? <>{children}</> : <Navigate to="/" replace />;
};

const AppRoutes: React.FC = () => {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<PublicRoute><LoginScreen /></PublicRoute>} />
        <Route path="/" element={<ProtectedRoute><HomeScreen /></ProtectedRoute>} />
        <Route path="/trading" element={<ProtectedRoute><TradingScreen /></ProtectedRoute>} />
        <Route path="/markets" element={<ProtectedRoute><MarketsScreen /></ProtectedRoute>} />
        <Route path="/portfolio" element={<ProtectedRoute><PortfolioScreen /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><HistoryScreen /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><ProfileScreen /></ProtectedRoute>} />
        <Route path="/security" element={<ProtectedRoute><SecurityScreen /></ProtectedRoute>} />
        <Route path="/user/:userId" element={<ProtectedRoute><UserDetail /></ProtectedRoute>} />
      </Routes>
    </Router>
  );
};

function App() {
  return (
    <ConvexProvider client={convex}>
      <ConvexAuthProvider client={convex}>
        <ThemeProvider>
          <AuthProvider>
            <TradingProvider>
              <div className="App">
                <AppRoutes />
                <BottomNavBar />
                <Toaster position="top-right" />
              </div>
            </TradingProvider>
          </AuthProvider>
        </ThemeProvider>
      </ConvexAuthProvider>
    </ConvexProvider>
  );
}

export default App;
