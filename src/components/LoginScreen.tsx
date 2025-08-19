import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader, Eye, EyeOff, CheckCircle, XCircle } from '../components/Icons.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { toast } from "sonner";

const checkPasswordStrength = (password: string) => {
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
  };
  const score = Object.values(checks).filter(Boolean).length;
  return { checks, score, strength: score < 3 ? 'weak' : score < 5 ? 'medium' : 'strong' };
};

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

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
    error?: string;
    showPasswordToggle?: boolean;
    onTogglePassword?: () => void;
}

const FormInput: React.FC<FormInputProps> = ({ 
    id, label, type = 'text', value, onChange, placeholder = '', 
    required = true, disabled = false, name, error, showPasswordToggle, onTogglePassword 
}) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-muted-foreground">{label}</label>
        <input 
          type={type} 
          id={id} 
          name={name || id} 
          value={value} 
          onChange={onChange} 
          placeholder={placeholder} 
          required={required} 
          disabled={disabled} 
          className="mt-1 block w-full px-3 py-2.5 bg-background border border-border rounded-md shadow-sm placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary" 
        />
    </div>
);

interface CountrySelectProps {
    id: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    name?: string;
    error?: string;
}

const CountrySelect: React.FC<CountrySelectProps> = ({ id, value, onChange, name, error }) => {
    const countries = [ "United States", "Canada", "United Kingdom", "Germany", "France", "Japan", "Australia", "India", "Brazil" ];
    return (
        <div>
            <label htmlFor={id} className="block text-sm font-medium text-muted-foreground">Country</label>
            <select 
                id={id} 
                name={name || id} 
                value={value} 
                onChange={onChange} 
                required 
                className={`mt-1 block w-full px-3 py-2.5 bg-background border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary ${
                    error ? 'border-destructive' : 'border-border'
                }`}
            >
                <option value="">Select a country</option>
                {countries.map(country => <option key={country} value={country}>{country}</option>)}
            </select>
            {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
        </div>
    );
};

const LoginScreen: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormDataState] = useState({ 
        name: '', email: '', password: '', confirmPassword: '', dateOfBirth: '', 
        country: '', address: '', mobileNumber: '', referralCode: '' 
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [passwordStrength, setPasswordStrength] = useState<any>(null);
    const navigate = useNavigate();

    const { login, signup, isLoading } = useAuth();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormDataState({ ...formData, [name]: value });
        
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors({ ...errors, [name]: '' });
        }
        
        // Update password strength in real-time
        if (name === 'password' && !isLogin) {
            setPasswordStrength(checkPasswordStrength(value));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        try {
            if (isLogin) {
                await login(formData.email, formData.password);
                toast.success("Signed in successfully!");
                navigate('/');
            } else {
                // Validate signup form
                if (!formData.name || formData.name.trim().length < 2) {
                    toast.error("Full name must be at least 2 characters long.");
                    return;
                }
                
                if (!isValidEmail(formData.email)) {
                    toast.error("Please enter a valid email address.");
                    return;
                }
                
                if (!formData.password || formData.password.length < 8) {
                    toast.error("Password must be at least 8 characters long.");
                    return;
                }
                
                if (!formData.mobileNumber || !/^\+?[\d\s\-\(\)]{10,}$/.test(formData.mobileNumber)) {
                    toast.error("Please enter a valid mobile number.");
                    return;
                }
                
                if (!formData.country) {
                    toast.error("Please select a country.");
                    return;
                }

                await signup(formData.name, formData.email, formData.password, {
                    mobileNumber: formData.mobileNumber,
                    dateOfBirth: formData.dateOfBirth,
                    country: formData.country,
                    address: formData.address,
                    referralCode: formData.referralCode,
                });
                toast.success("Account created successfully! Welcome!");
                navigate('/');
            }
        } catch (err) {
            const error = err as Error;
            console.error(error.message);
            let toastTitle = "An error occurred.";
            if (error.message.includes("User already exists")) {
                toastTitle = "This email is already in use. Try signing in.";
                setIsLogin(true);
            } else if (error.message.includes("Invalid password") || error.message.includes("Incorrect password")) {
                toastTitle = "Invalid credentials. Please try again.";
            } else if (isLogin) {
                toastTitle = "Could not sign in. Do you need to sign up?";
            } else {
                toastTitle = "Could not sign up. Please try again.";
            }
            toast.error(toastTitle);
        }
    };

    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
             <div className="w-full max-w-md mx-auto">
                 <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold text-primary">NISA Investment Pro</h1>
                    <p className="text-muted-foreground mt-2">{isLogin ? 'Sign in to continue' : 'Create an account to get started'}</p>
                </div>
                <div className="bg-card p-8 rounded-2xl shadow-xl border border-border">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {isLogin ? (
                             <>
                                <FormInput name="email" id="email" label="Email Address" type="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" />
                                <FormInput name="password" id="password" label="Password" type="password" value={formData.password} onChange={handleChange} placeholder="••••••••" />
                            </>
                        ) : (
                            <>
                                <FormInput name="name" id="name" label="Full Name" value={formData.name} onChange={handleChange} placeholder="Alex Johnson" />
                                <FormInput name="email" id="email" label="Email Address" type="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" />
                                <FormInput name="password" id="password" label="Password" type="password" value={formData.password} onChange={handleChange} placeholder="••••••••" />
                                <FormInput name="mobileNumber" id="mobileNumber" label="Mobile Number" type="tel" value={formData.mobileNumber} onChange={handleChange} placeholder="+1 234 567 890" required />
                                <FormInput name="dateOfBirth" id="dateOfBirth" label="Date of Birth" type="date" value={formData.dateOfBirth} onChange={handleChange} />
                                <CountrySelect name="country" id="country" value={formData.country} onChange={handleChange} />
                                <FormInput name="address" id="address" label="Residential Address" value={formData.address} onChange={handleChange} placeholder="123 Market St" />
                                <FormInput name="referralCode" id="referralCode" label="Referral Code (Optional)" value={formData.referralCode} onChange={handleChange} placeholder="Enter code" required={false} />
                            </>
                        )}
                        
                        <button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 transition-colors mt-4">
                            {isLoading ? <Loader className="animate-spin" /> : (isLogin ? 'Sign In' : 'Create Account')}
                        </button>
                    </form>
                    <p className="mt-6 text-center text-sm text-muted-foreground">
                        {isLogin ? "Don't have an account?" : "Already have an account?"}
                        <button onClick={() => { setIsLogin(!isLogin); }} className="ml-1 font-semibold text-primary hover:underline">
                            {isLogin ? 'Sign up' : 'Sign in'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default LoginScreen;
