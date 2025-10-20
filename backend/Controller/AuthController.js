import { poolPromise, sql } from '../Database.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { createRequire } from 'module';

// Use createRequire to import nodemailer properly
const require = createRequire(import.meta.url);
const nodemailer = require('nodemailer');

// Check email configuration at startup
let emailConfigured = false;

if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  emailConfigured = true;
  console.log('Email notifications enabled');
} else {
  console.log('Email notifications disabled - no credentials configured');
}

// Email configuration with timeout settings
const transporter = emailConfigured ? nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  // Add timeout settings
  connectionTimeout: 5000, // 5 seconds
  greetingTimeout: 5000,
  socketTimeout: 10000
}) : null;

// Login Api - OPTIMIZED VERSION
export const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Input validation
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email and password are required' 
      });
    }

    // Find user by email in Staff table
    const pool = await poolPromise;
    const findUserQuery = `SELECT Id, Name, Email, Role, Password FROM Staff WHERE Email = @Email`;
    const findUserRequest = pool.request();
    findUserRequest.input('Email', sql.NVarChar, email);
    const result = await findUserRequest.query(findUserQuery);

    if (result.recordset.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    const user = result.recordset[0];

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.Password);
    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid email or password' 
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.Id,
        email: user.Email,
        role: user.Role
      },
      process.env.JWT_SECRET || 'your_secret_key',
      { expiresIn: '24h' }
    );

    // IMPORTANT: Send response IMMEDIATELY, then send email in background
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.Id,
        name: user.Name,
        email: user.Email,
        role: user.Role
      }
    });

    // Send login notification email in background (NON-BLOCKING)
    setImmediate(async () => {
      try {
        // Only send email if environment variables are set
        if (!emailConfigured || !transporter) {
          console.log('Email credentials not configured, skipping notification');
          return;
        }

        const currentDate = new Date().toLocaleString();
        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: email,
          subject: 'Login Notification - POS System',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
              <h2 style="color: #22c55e; text-align: center;">🔐 Login Notification</h2>
              <p>Hello <strong>${user.Name}</strong>,</p>
              <p>We noticed that you just logged into your POS System account.</p>
              
              <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #333;">Login Details:</h3>
                <ul style="list-style: none; padding: 0;">
                  <li><strong>📧 Email:</strong> ${email}</li>
                  <li><strong>👤 Role:</strong> ${user.Role}</li>
                  <li><strong>🕒 Time:</strong> ${currentDate}</li>
                  <li><strong>🌐 Browser:</strong> Web Application</li>
                </ul>
              </div>
              
              <p>If this was not you, please contact your system administrator immediately.</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <p style="color: #666; font-size: 14px;">
                  This is an automated security notification from your POS System.
                </p>
              </div>
              
              <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
              <p style="text-align: center; color: #999; font-size: 12px;">
                © 2025 POS System | Secure Business Management
              </p>
            </div>
          `
        };

        await transporter.sendMail(mailOptions);
        console.log('Background login notification email sent to:', email);
      } catch (emailError) {
        console.error('Background email error (non-critical):', emailError.message);
      }
    });

  } catch (err) {
    console.error('Error during login:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during login' 
    });
  }
};