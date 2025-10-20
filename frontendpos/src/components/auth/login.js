import { useState } from "react"
import "./login.css"
import { Link, useNavigate } from "react-router-dom"
import axios from "axios"
import emailjs from '@emailjs/browser';

// Toast Component - Centered
const Toast = ({ message, type, onClose }) => {
    return (
        <div className={`toast toast-${type}`} style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: type === 'success' ? '#d4edda' : '#f8d7da',
            border: `1px solid ${type === 'success' ? '#c3e6cb' : '#f5c6cb'}`,
            color: type === 'success' ? '#155724' : '#721c24',
            padding: '20px 25px',
            borderRadius: '12px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            maxWidth: '500px',
            minWidth: '350px',
            zIndex: 10000,
            animation: 'popIn 0.4s ease-out',
            textAlign: 'center'
        }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ fontSize: '24px', marginBottom: '10px' }}>
                    {type === 'success' ? '🎉' : '❌'}
                </div>
                <div style={{ fontWeight: 'bold', fontSize: '18px', marginBottom: '10px' }}>
                    {type === 'success' ? 'Login Successful!' : 'Login Failed!'}
                </div>
                <div style={{ fontSize: '14px', lineHeight: '1.5', marginBottom: '15px' }}>
                    {message}
                </div>
                <button 
                    onClick={onClose}
                    style={{
                        background: type === 'success' ? '#28a745' : '#dc3545',
                        color: 'white',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: 'bold'
                    }}
                >
                    OK
                </button>
            </div>
        </div>
    );
};

// Overlay Component to darken background
const Overlay = ({ onClick }) => {
    return (
        <div 
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                zIndex: 9999
            }}
            onClick={onClick}
        />
    );
};

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [toast, setToast] = useState(null);
    const navigate = useNavigate();

    // EmailJS configuration
    const EMAILJS_SERVICE_ID = 'service_u96y7bx';
    const EMAILJS_TEMPLATE_ID = 'template_z8w7ubc';
    const EMAILJS_PUBLIC_KEY = 'sNp_8ujlFAPgxFptv';

    const handleEmail = (e) => setEmail(e.target.value);
    const handlePassword = (e) => setPassword(e.target.value);

    // Toast functions
    const showToast = (message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => {
            setToast(null);
        }, 5000); // Auto close after 5 seconds
    };

    const closeToast = () => {
        setToast(null);
    };

    const validateEmail = (email) => {
        if (!email) return 'Email is required';
        const valid = String(email)
            .toLowerCase()
            .match(
                /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
            );
        return valid ? '' : 'Email is invalid';
    };

    const validatePassword = (password) => {
        if (!password) return 'Password is required';
        return '';
    };

    // Function to send login notification email
    const sendLoginNotification = async (userEmail, userName) => {
        try {
            const templateParams = {
                to_email: userEmail,
                to_name: userName || 'User',
                from_name: 'POS System',
                message: 'You have successfully logged into your POS account.',
                login_time: new Date().toLocaleString(),
                login_location: 'Web Application',
                device_info: navigator.userAgent.split(')')[0] + ')',
                ip_address: 'Your current location',
                subject: 'Login Notification - POS System'
            };

            await emailjs.send(
                EMAILJS_SERVICE_ID,
                EMAILJS_TEMPLATE_ID,
                templateParams,
                EMAILJS_PUBLIC_KEY
            );

            return true;
        } catch (error) {
            return false;
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        // Validate inputs
        const emailError = validateEmail(email);
        const passwordError = validatePassword(password);

        if (!email || !password) {
            setError("All fields are required");
            setIsLoading(false);
            return;
        }
        
        if (emailError) {
            setError(emailError);
            setIsLoading(false);
            return;
        }
        
        if (passwordError) {
            setError(passwordError);
            setIsLoading(false);
            return;
        }

        try {
            const response = await axios.post("http://localhost:3001/api/auth/login", {
                email,
                password,
            });

            if (response.data.success) {
                // Store user data and token in localStorage
                localStorage.setItem('token', response.data.token);
                localStorage.setItem('user', JSON.stringify(response.data.user));
                
                // Send login notification email
                const emailSent = await sendLoginNotification(
                    email, 
                    response.data.user.name || response.data.user.email
                );
                
                // Show success toast message
                if (emailSent) {
                    showToast(
                        `📧 A login notification has been sent to: ${email}. Redirecting to dashboard...`,
                        'success'
                    );
                } else {
                    showToast(
                        `⚠️ Email notification could not be sent, but login was successful. Redirecting to dashboard...`,
                        'success'
                    );
                }
                
                // Clear form
                setEmail('');
                setPassword('');
                
                // Redirect after showing toast
                setTimeout(() => {
                    navigate('/products');
                }, 3000); // Wait 3 seconds before redirect
            } else {
                setError(response.data.message || 'Login failed');
            }
        } catch (err) {
            if (err.response && err.response.data && err.response.data.message) {
                setError(err.response.data.message);
            } else if (err.response && err.response.status === 401) {
                setError('Invalid email or password. Please try again.');
            } else if (err.response && err.response.status === 404) {
                setError('Account not found. Please check your email or sign up.');
            } else if (err.response && err.response.status === 400) {
                setError('Invalid login credentials. Please check your information.');
            } else if (err.code === 'NETWORK_ERROR' || err.message === 'Network Error') {
                setError('Network error. Please check your connection and try again.');
            } else {
                setError('Error occurred during login. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            {/* Toast Notification with Overlay */}
            {toast && (
                <>
                    <Overlay onClick={closeToast} />
                    <Toast 
                        message={toast.message} 
                        type={toast.type} 
                        onClose={closeToast}
                    />
                </>
            )}

            <div className="login-container">
                <div className="login-card">
                    {/* Header Section */}
                    <div className="login-header">
                        <div className="logo"></div>
                        <h1 className="login-title">Welcome Back</h1>

                        <div className="auth-links">
                            <span className="separator">•</span>
                            <span className="dashboard-text">Admin Portal</span>
                        </div>
                    </div>

                    {/* Form Section - Properly Contained */}
                    <div className="form-section">
                        <h3 className="form-title">Enter your credentials</h3>

                        {error && <div className="error-message">{error}</div>}

                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label htmlFor="email" className="form-label">
                                    Email Address
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    className="form-input"
                                    placeholder="Enter your email"
                                    onChange={handleEmail}
                                    value={email}
                                    required
                                    disabled={isLoading}
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="password" className="form-label">
                                    Password
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    className="form-input"
                                    placeholder="Enter your password"
                                    onChange={handlePassword}
                                    value={password}
                                    required
                                    disabled={isLoading}
                                />
                            </div>

                            <button 
                                type="submit" 
                                className={`submit-btn ${isLoading ? "loading" : ""}`} 
                                disabled={isLoading}
                            >
                                {isLoading ? "Signing In..." : "Sign In"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* CSS for toast animation */}
            <style jsx>{`
                @keyframes popIn {
                    0% {
                        transform: translate(-50%, -50%) scale(0.7);
                        opacity: 0;
                    }
                    50% {
                        transform: translate(-50%, -50%) scale(1.05);
                        opacity: 0.8;
                    }
                    100% {
                        transform: translate(-50%, -50%) scale(1);
                        opacity: 1;
                    }
                }
            `}</style>
        </>
    );
}