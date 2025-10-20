import React, { useState } from 'react';
import './signup.css';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import emailjs from '@emailjs/browser';
import Sidebar from '../Layout/sidebar';

function Signup() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [role, setRole] = useState('Cashier'); // Changed default to Cashier
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const navigate = useNavigate();

    // EmailJS configuration
    const EMAILJS_SERVICE_ID = 'service_u96y7bx';
    const EMAILJS_TEMPLATE_ID = 'template_z8w7ubc';
    const EMAILJS_PUBLIC_KEY = 'sNp_8ujlFAPgxFptv';

    // Check user role on component mount
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    
    // If user is Cashier, show access denied
    if (currentUser.role === 'Cashier') {
        return (
            <div className="main">
                <Sidebar />
                <div className="main-content">
                    <div className='signup-container' style={{
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        minHeight: '100vh',
                        padding: '20px'
                    }}>
                        <div className='form-container' style={{
                            maxWidth: '700px',
                            width: '100%',
                            margin: '0 auto'
                        }}>
                            <div style={{
                                background: '#f8d7da',
                                border: '1px solid #f5c6cb',
                                color: '#721c24',
                                padding: '30px',
                                borderRadius: '8px',
                                textAlign: 'center'
                            }}>
                                <h2 style={{ color: '#721c24', marginBottom: '20px' }}>🚫 Access Denied</h2>
                                <p style={{ fontSize: '18px', marginBottom: '15px' }}>
                                    <strong>Sorry!</strong> You do not have permission to register new staff members.
                                </p>
                                <p style={{ fontSize: '14px', marginBottom: '20px' }}>
                                    <strong>Your Role:</strong> {currentUser.role}<br/>
                                    <strong>Required Roles:</strong> Admin or Manager only
                                </p>
                                
                                <div style={{ 
                                    marginTop: '25px', 
                                    padding: '20px', 
                                    background: '#fff3cd', 
                                    borderRadius: '8px',
                                    border: '1px solid #ffeaa7'
                                }}>
                                    <h3 style={{ color: '#856404', marginBottom: '15px' }}>💡 What you can do as a Cashier:</h3>
                                    <ul style={{ 
                                        textAlign: 'left', 
                                        marginTop: '15px',
                                        listStyle: 'none',
                                        padding: 0
                                    }}>
                                        <li style={{ padding: '5px 0', color: '#856404' }}>✅ Process customer orders and sales</li>
                                        <li style={{ padding: '5px 0', color: '#856404' }}>✅ View and search product catalog</li>
                                        <li style={{ padding: '5px 0', color: '#856404' }}>✅ Handle payment transactions</li>
                                        <li style={{ padding: '5px 0', color: '#856404' }}>✅ Check current stock levels</li>
                                        <li style={{ padding: '5px 0', color: '#856404' }}>✅ Assist customers with purchases</li>
                                    </ul>
                                </div>

                                <div style={{ marginTop: '20px' }}>
                                    <Link to="/dashboard" style={{
                                        background: '#007bff',
                                        color: 'white',
                                        padding: '10px 20px',
                                        textDecoration: 'none',
                                        borderRadius: '5px',
                                        display: 'inline-block'
                                    }}>
                                        Return to Dashboard
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Filter role options based on current user's role
    const getAvailableRoles = () => {
        if (currentUser.role === 'Admin') {
            return [
                { value: 'Admin', label: 'Admin', description: 'Full system access - can manage users, settings, and all operations' },
                { value: 'Manager', label: 'Manager', description: 'Can manage staff, view reports, and handle operations' },
                { value: 'Cashier', label: 'Cashier', description: 'Point of sale access - can process transactions and handle customer payments' }
            ];
        } else if (currentUser.role === 'Manager') {
            return [
                { value: 'Cashier', label: 'Cashier', description: 'Point of sale access - can process transactions and handle customer payments' }
            ];
        }
        return []; // Cashiers can't create accounts
    };

    const roleOptions = getAvailableRoles();

    const handleName = (e) => {
        const value = e.target.value;
        setName(value);
        // Clear error when user starts typing
        if (error && value.trim()) setError('');
    };
    
    const handleEmail = (e) => {
        const value = e.target.value;
        setEmail(value);
        // Clear error when user starts typing
        if (error && value.trim()) setError('');
    };
    
    const handlePassword = (e) => {
        const value = e.target.value;
        setPassword(value);
        // Clear error when user starts typing
        if (error && value) setError('');
    };
    
    const handleConfirmPassword = (e) => {
        const value = e.target.value;
        setConfirmPassword(value);
        // Clear error when user starts typing
        if (error && value) setError('');
    };

    const handleRole = (e) => {
        const value = e.target.value;
        setRole(value);
        if (error) setError('');
    };

    const validateEmail = (email) => {
        if (!email || email.trim() === '') return 'Email is required';
        
        // More flexible email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email.trim()) ? '' : 'Please enter a valid email address';
    };

    const validatePassword = (password) => {
        if (!password || password === '') return 'Password is required';
        if (password.length < 6) return 'Password must be at least 6 characters';
        return '';
    };

    const validateName = (name) => {
        if (!name || name.trim() === '') return 'Full name is required';
        if (name.trim().length < 2) return 'Name must be at least 2 characters';
        return '';
    };

    const validateRole = (role) => {
        const validRoles = roleOptions.map(option => option.value);
        if (!role || !validRoles.includes(role)) return 'Please select a valid role';
        return '';
    };

    // Function to send welcome email
    const sendWelcomeEmail = async (userEmail, userName, userRole) => {
        try {
            const templateParams = {
                to_email: userEmail,
                to_name: userName,
                from_name: 'POS System',
                message: `Welcome to our POS System! Your account has been successfully created with ${userRole} access.`,
                signup_time: new Date().toLocaleString(),
                account_details: `Your account is now active with ${userRole} privileges.`,
                next_steps: 'You can now log in and start using the features available to your role.',
                subject: `Welcome to POS System - ${userRole} Account Created`
            };

            const result = await emailjs.send(
                EMAILJS_SERVICE_ID,
                EMAILJS_TEMPLATE_ID,
                templateParams,
                EMAILJS_PUBLIC_KEY
            );

            console.log('Welcome email sent successfully:', result);
            return true;
        } catch (error) {
            console.error('Failed to send welcome email:', error);
            return false;
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        // Trim values for validation
        const trimmedName = name.trim();
        const trimmedEmail = email.trim();

        console.log('Form values before validation:', {
            name: trimmedName,
            email: trimmedEmail,
            password: password,
            confirmPassword: confirmPassword,
            role: role
        });

        // Check if any field is empty FIRST
        if (!trimmedName || !trimmedEmail || !password || !confirmPassword || !role) {
            const missingFields = [];
            if (!trimmedName) missingFields.push('Full Name');
            if (!trimmedEmail) missingFields.push('Email');
            if (!password) missingFields.push('Password');
            if (!confirmPassword) missingFields.push('Confirm Password');
            if (!role) missingFields.push('Role');
            
            setError(`Please fill in the following required fields: ${missingFields.join(', ')}`);
            setIsLoading(false);
            return;
        }

        // Validate individual fields only after confirming they're not empty
        const nameError = validateName(trimmedName);
        if (nameError) {
            setError(nameError);
            setIsLoading(false);
            return;
        }

        const emailError = validateEmail(trimmedEmail);
        if (emailError) {
            setError(emailError);
            setIsLoading(false);
            return;
        }

        const passwordError = validatePassword(password);
        if (passwordError) {
            setError(passwordError);
            setIsLoading(false);
            return;
        }

        const roleError = validateRole(role);
        if (roleError) {
            setError(roleError);
            setIsLoading(false);
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            setIsLoading(false);
            return;
        }

        // Prepare data for backend
        const signupData = {
            name: trimmedName,
            email: trimmedEmail.toLowerCase(),
            password: password,
            role: role // Now sends the selected role instead of hardcoded 'Staff'
        };

        console.log('Sending signup data to backend:', signupData);

        try {
            const response = await axios.post('http://localhost:3001/api/auth/signup', signupData, {
                headers: {
                    'Content-Type': 'application/json',
                },
                timeout: 15000, // Increased timeout
            });

            console.log('Signup response:', response.data);

            if (response.data && response.data.success) {
                // Send welcome email
                const emailSent = await sendWelcomeEmail(trimmedEmail, trimmedName, role);
                
                // Show success message
                if (emailSent) {
                    alert(`🎉 ${role} account created successfully!\n\n📧 A welcome email has been sent to: ${trimmedEmail}\n\nRedirecting to login...`);
                } else {
                    alert(`🎉 ${role} account created successfully!\n\n⚠️ Note: Welcome email could not be sent, but your account was created successfully.\n\nRedirecting to login...`);
                }
                
                // Reset form
                setName('');
                setEmail('');
                setPassword('');
                setConfirmPassword('');
                setRole('Cashier'); // Reset to default Cashier
                
                // Redirect to login page
                navigate('/login');
            } else {
                setError(response.data?.message || 'Signup failed. Please try again.');
            }
        } catch (err) {
            console.error('Full signup error:', err);
            console.error('Error response data:', err.response?.data);
            console.error('Error status:', err.response?.status);
            console.error('Error headers:', err.response?.headers);

            // Handle specific backend errors
            if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else if (err.response?.data?.error) {
                setError(err.response.data.error);
            } else if (err.response?.status === 400) {
                // Check if it's a validation error from backend
                const errorData = err.response.data;
                if (typeof errorData === 'string') {
                    setError(errorData);
                } else if (errorData && errorData.details) {
                    setError(errorData.details);
                } else {
                    setError('Invalid data provided. Please check all fields and try again.');
                }
            } else if (err.response?.status === 409) {
                setError('An account with this email already exists. Please use a different email address.');
            } else if (err.response?.status === 422) {
                setError('Validation failed. Please check your input and try again.');
            } else if (err.response?.status === 500) {
                setError('Server error. Please try again later.');
            } else if (err.code === 'ECONNABORTED') {
                setError('Request timeout. Please check your connection and try again.');
            } else if (err.code === 'NETWORK_ERROR' || err.message === 'Network Error') {
                setError('Network error. Please check your connection and try again.');
            } else {
                setError('An unexpected error occurred. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="main">
            <Sidebar />
            <div className="main-content">
                <div className='signup-container' style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: '100vh',
                    padding: '20px'
                }}>
                    <div className='form-container' style={{
                        maxWidth: '700px',
                        width: '100%',
                        margin: '0 auto',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center'
                    }}>
                        <div className='header'>
                            <h1>Create Staff Account</h1>
                            <div className='auth-links'>
                                <Link to="/login" className='logout-link'>LOGIN</Link>
                                <span className='separator'>/</span>
                                <span className='dashboard-text'>{currentUser.role} Portal</span>
                            </div>
                        </div>
                        
                        {/* Role restriction info for Managers */}
                        {currentUser.role === 'Manager' && (
                            <div style={{ 
                                background: '#fff3cd', 
                                border: '1px solid #ffeaa7', 
                                color: '#856404', 
                                padding: '15px', 
                                borderRadius: '5px', 
                                marginBottom: '20px' 
                            }}>
                                <strong>Manager Permissions:</strong> You can only create Cashier accounts. Contact an Admin to create Manager or Admin accounts.
                            </div>
                        )}

                        <div className='form-section'>
                            <h3>Create new staff account</h3>
                            
                            {error && <div className='error-message'>{error}</div>}
                            
                            {/* Debug info - remove this in production */}
                            {/* {process.env.NODE_ENV === 'development' && (
                                <div style={{
                                    backgroundColor: '#f3f4f6',
                                    padding: '10px',
                                    marginBottom: '10px',
                                    fontSize: '12px',
                                    borderRadius: '4px'
                                }}>
                                    Debug: Name="{name}" | Email="{email}" | Password length={password.length} | Confirm length={confirmPassword.length} | Role="{role}"
                                </div>
                            )} */}
                            
                            <form onSubmit={handleSubmit}>
                                <div className='form-group'>
                                    <label htmlFor='name'>Full Name</label>
                                    <input 
                                        id='name'
                                        type='text' 
                                        placeholder='Enter Full Name' 
                                        onChange={handleName} 
                                        value={name}
                                        required
                                        disabled={isLoading}
                                        autoComplete="name"
                                    />
                                </div>
                                
                                <div className='form-group'>
                                    <label htmlFor='email'>Email</label>
                                    <input 
                                        id='email'
                                        type='email' 
                                        placeholder='Enter Email' 
                                        onChange={handleEmail} 
                                        value={email}
                                        required
                                        disabled={isLoading}
                                        autoComplete="email"
                                    />
                                </div>

                                <div className='form-group'>
                                    <label htmlFor='role'>Role</label>
                                    <select 
                                        id='role'
                                        onChange={handleRole} 
                                        value={role}
                                        required
                                        disabled={isLoading}
                                        className='role-select'
                                    >
                                        {roleOptions.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                    <div className='role-description'>
                                        {roleOptions.find(option => option.value === role)?.description}
                                    </div>
                                </div>
                                
                                <div className='form-group'>
                                    <label htmlFor='password'>Password</label>
                                    <div className='password-input-wrapper'>
                                        <input 
                                            id='password'
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder='Enter Password (min 6 characters)' 
                                            onChange={handlePassword} 
                                            value={password}
                                            required
                                            disabled={isLoading}
                                            autoComplete="new-password"
                                            style={{ paddingRight: '45px' }}
                                        />
                                        <button 
                                            type='button'
                                            className='password-toggle-btn'
                                            onClick={() => setShowPassword(!showPassword)}
                                            disabled={isLoading}
                                            tabIndex="-1"
                                        >
                                            {showPassword ? '👁️' : '👁️‍🗨️'}
                                        </button>
                                    </div>
                                </div>
                                
                                <div className='form-group'>
                                    <label htmlFor='confirmPassword'>Confirm Password</label>
                                    <div className='password-input-wrapper'>
                                        <input 
                                            id='confirmPassword'
                                            type={showConfirmPassword ? 'text' : 'password'}
                                            placeholder='Confirm Password' 
                                            onChange={handleConfirmPassword} 
                                            value={confirmPassword}
                                            required
                                            disabled={isLoading}
                                            autoComplete="new-password"
                                            style={{ paddingRight: '45px' }}
                                        />
                                        <button 
                                            type='button'
                                            className='password-toggle-btn'
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            disabled={isLoading}
                                            tabIndex="-1"
                                        >
                                            {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                                        </button>
                                    </div>
                                </div>

                                <button 
                                    type='submit' 
                                    className='save-btn'
                                    disabled={isLoading}
                                >
                                    {isLoading ? 'Creating Account...' : `Create ${role} Account`}
                                </button>
                            </form>

                            <div className='auth-footer'>
                                <p>Already have an account? <Link to="/login">Login here</Link></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Signup;