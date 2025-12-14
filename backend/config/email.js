import dotenv from 'dotenv';
dotenv.config();

import nodemailer from 'nodemailer';

// Function to create fresh transporter (avoids stale connections)
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    pool: false,
    maxConnections: 1,
    maxMessages: 1,
  });
};

// Test connection on startup
const testConnection = async () => {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('✅ Email server is ready to send messages');
  } catch (error) {
    console.error('❌ Email configuration error:', error.message);
  }
};

testConnection();

// Function to send OTP email
export const sendOTPEmail = async (email, otp, name = 'User') => {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"KLE Hostel Portal" <${process.env.EMAIL_FROM}>`,
      to: email,
      subject: 'Email Verification - KLE Hostel Portal',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f5f5f5;
              padding: 20px;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              border-radius: 10px;
              padding: 30px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 2px solid #4a6ee0;
            }
            .header h1 {
              color: #4a6ee0;
              margin-bottom: 10px;
            }
            .content {
              margin: 20px 0;
            }
            .otp-box {
              background: #f8f9fa;
              border: 2px solid #4a6ee0;
              padding: 25px;
              margin: 25px 0;
              text-align: center;
              border-radius: 8px;
            }
            .otp-code {
              font-size: 36px;
              font-weight: bold;
              color: #4a6ee0;
              letter-spacing: 5px;
              font-family: monospace;
              margin: 15px 0;
            }
            .info-box {
              background: #fff8e1;
              border: 1px solid #ffd54f;
              padding: 15px;
              border-radius: 6px;
              margin: 20px 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #eee;
              color: #666;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>KLE Hostel Portal</h1>
              <p>Email Verification Required</p>
            </div>
            
            <div class="content">
              <p>Hello <strong>${name}</strong>,</p>
              
              <p>Thank you for registering with KLE Hostel Maintenance Portal. 
              Please use the OTP below to verify your email address:</p>
              
              <div class="otp-box">
                <p style="margin:0; color:#666;">Your verification code:</p>
                <div class="otp-code">${otp}</div>
                <p style="margin:10px 0 0 0; color:#666;">Valid for 1 minute </p>
              </div>
              
              <div class="info-box">
                <p style="margin:0; color:#d32f2f; font-weight:bold;">⚠️ Security Notice</p>
                <p style="margin:8px 0 0 0; color:#666;">Do not share this OTP with anyone. KLE staff will never ask for your verification code.</p>
              </div>
              
              <p>If you didn't request this, please ignore this email.</p>
            </div>
            
            <div class="footer">
              <p>KLE Technological University - Hostel Management</p>
              <p>This is an automated email, please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Verification email sent to', email, info.messageId);
    
    transporter.close();
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending OTP email:', error.message);
    return { success: false, error: error.message };
  }
};

// Function to send complaint status update email
export const sendStatusUpdateEmail = async (email, complaintTitle, status, name = 'Student') => {
  if (!status) {
    console.log('⚠️ Status is undefined, skipping email');
    return;
  }

  try {
    const transporter = createTransporter();
    
    const getStatusColor = (status) => {
      const statusLower = status.toLowerCase();
      if (statusLower.includes('resolved')) return '#10b981';
      if (statusLower.includes('progress')) return '#f59e0b';
      return '#6b7280';
    };

    const mailOptions = {
      from: `"KLE Hostel Portal" <${process.env.EMAIL_FROM}>`,
      to: email,
      subject: `Complaint Status Update - ${complaintTitle}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              background-color: #f5f5f5;
              padding: 20px;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background: white;
              border-radius: 10px;
              padding: 30px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 2px solid #4a6ee0;
            }
            .header h1 {
              color: #4a6ee0;
              margin-bottom: 10px;
            }
            .status-box {
              background: #f8f9fa;
              padding: 25px;
              margin: 25px 0;
              text-align: center;
              border-radius: 8px;
              border-left: 5px solid ${getStatusColor(status)};
            }
            .status-text {
              font-size: 28px;
              font-weight: bold;
              color: ${getStatusColor(status)};
              margin: 10px 0;
            }
            .details {
              background: #f0f4ff;
              padding: 20px;
              border-radius: 6px;
              margin: 20px 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #eee;
              color: #666;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Complaint Status Update</h1>
              <p>KLE Hostel Maintenance Portal</p>
            </div>
            
            <div>
              <p>Hello <strong>${name}</strong>,</p>
              
              <p>Your complaint status has been updated:</p>
              
              <div class="details">
                <p><strong>Complaint:</strong> ${complaintTitle}</p>
                <p><strong>Updated:</strong> ${new Date().toLocaleDateString('en-IN')}</p>
              </div>
              
              <div class="status-box">
                <p style="margin:0; color:#666;">New Status</p>
                <div class="status-text">${status}</div>
                ${status.toLowerCase().includes('resolved') ? 
                  '<p style="margin:15px 0 0 0; color:#666;">✅ Your complaint has been resolved. Please provide feedback.</p>' : 
                  ''}
              </div>
              
              <p>Login to your dashboard to view complete details.</p>
            </div>
            
            <div class="footer">
              <p>KLE Technological University - Hostel Management System</p>
              <p>This is an automated notification.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log('✅ Status update email sent to', email);
    
    transporter.close();
  } catch (error) {
    console.error('❌ Error sending status email:', error.message);
  }
};

export default createTransporter;