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

    // Construct path to logo
    const logoPath = 'e:\\Web_Portal\\frontend\\src\\assets\\kle_logo.png';

    const mailOptions = {
      from: `"KLE Hostel Portal" <${process.env.EMAIL_FROM}>`,
      to: email,
      subject: 'Email Verification - KLE Hostel Portal',
      attachments: [{
        filename: 'kle_logo.png',
        path: logoPath,
        cid: 'klelogo'
      }],
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              color: #333;
              background-color: #fff;
              margin: 0;
              padding: 20px;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
            }
            
            /* Header Centered */
            .header {
              text-align: center;
              margin-bottom: 25px;
            }
            .logo {
              max-width: 100px;
              height: auto;
              margin-bottom: 10px;
            }
            .header-title {
              font-size: 20px;
              font-weight: bold;
              color: #b0100d; /* KLE Red */
              margin: 0;
            }
            .header-subtitle {
              font-size: 14px;
              color: #666;
              margin: 5px 0 0 0;
            }
            
            hr {
              border: 0;
              border-top: 1px solid #eee;
              margin: 20px 0;
            }
            
            /* OTP Box */
            .otp-box {
              background-color: #f8f9fa;
              border: 1px solid #e1e4e8;
              border-radius: 8px;
              padding: 30px;
              text-align: center;
              margin: 25px 0;
            }
            .otp-code {
              font-family: monospace;
              font-size: 32px;
              font-weight: bold;
              color: #b0100d;
              letter-spacing: 5px;
              margin: 15px 0;
            }
            .otp-label {
              color: #666;
              font-size: 14px;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .expiry {
              font-size: 13px;
              color: #888;
            }
            
            .warning-text {
              font-size: 13px;
              color: #666;
              text-align: center;
              margin-top: 20px;
              background-color: #fff3cd;
              color: #856404;
              padding: 10px;
              border-radius: 4px;
            }

            .footer {
              text-align: center;
              font-size: 12px;
              color: #888;
              margin-top: 40px;
              border-top: 1px solid #eee;
              padding-top: 20px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            
            <div class="header">
               <img src="cid:klelogo" alt="KLE Logo" class="logo" />
               <h1 class="header-title">Email Verification</h1>
               <p class="header-subtitle">Hostel Maintenance Portal</p>
            </div>

            <hr />
            
            <p>Hello <strong>${name}</strong>,</p>
            <p>Thank you for registering. Please use the OTP below to verify your email address:</p>
            
            <div class="otp-box">
              <div class="otp-label">Your Verification Code</div>
              <div class="otp-code">${otp}</div>
              <div class="expiry">Valid for 1 minute</div>
            </div>
            
            <div class="warning-text">
              Do not share this OTP with anyone.
            </div>

            <div class="footer">
              KLE Technological University - Hostel Management System<br>
              This is an automated notification.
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
export const sendStatusUpdateEmail = async (email, complaintTitle, status, name = 'Student', complaintId = 'N/A') => {
  if (!status) {
    console.log('⚠️ Status is undefined, skipping email');
    return;
  }

  try {
    const transporter = createTransporter();

    // Construct path to logo
    const logoPath = 'e:\\Web_Portal\\frontend\\src\\assets\\kle_logo.png';

    const getStatusColor = (status) => {
      const s = status.toLowerCase();
      if (s.includes('resolved')) return '#10b981'; // Green
      if (s.includes('progress')) return '#f59e0b'; // Orange
      return '#6b7280'; // Gray
    };

    const statusColor = getStatusColor(status);

    const mailOptions = {
      from: `"KLE Hostel Portal" <${process.env.EMAIL_FROM}>`,
      to: email,
      subject: `[#${complaintId}] Complaint Status Update`,
      attachments: [{
        filename: 'kle_logo.png',
        path: logoPath,
        cid: 'klelogo'
      }],
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              color: #333;
              background-color: #fff;
              margin: 0;
              padding: 20px;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
            }
            
            /* Header Centered */
            .header {
              text-align: center;
              margin-bottom: 25px;
            }
            .logo {
              max-width: 100px;
              height: auto;
              margin-bottom: 10px;
            }
            .header-title {
              font-size: 20px;
              font-weight: bold;
              color: #b0100d; /* KLE Red */
              margin: 0;
            }
            .header-subtitle {
              font-size: 14px;
              color: #666;
              margin: 5px 0 0 0;
            }
            
            hr {
              border: 0;
              border-top: 1px solid #eee;
              margin: 20px 0;
            }
            
            /* Details Box */
            .details-box {
              background-color: #f8f9fa;
              padding: 25px;
              border-radius: 8px;
              margin: 25px 0;
              border: 1px solid #eee;
            }
            .details-row {
              margin-bottom: 12px;
              font-size: 15px;
            }
            .details-row:last-child {
              margin-bottom: 0;
            }
            .label {
              font-weight: bold;
              color: #555;
              display: inline-block;
              width: 100px;
            }
            
            /* Status Styling inside details */
            .status-badge {
              font-weight: bold;
              color: ${statusColor};
              font-size: 16px;
            }

            .footer {
              text-align: center;
              font-size: 12px;
              color: #888;
              margin-top: 40px;
              border-top: 1px solid #eee;
              padding-top: 20px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            
            <div class="header">
               <img src="cid:klelogo" alt="KLE Logo" class="logo" />
               <h1 class="header-title">Status Update</h1>
               <p class="header-subtitle">Hostel Maintenance Portal</p>
            </div>

            <hr />
            
            <p>Hello <strong>${name}</strong>,</p>
            <p>Your complaint status has been updated:</p>
            
            <div class="details-box">
               <div class="details-row">
                <span class="label">Complaint:</span> ${complaintTitle}
              </div>
              
              <div class="details-row">
                <span class="label">Status:</span> 
                <span class="status-badge">${status}</span>
              </div>
              
              <div class="details-row">
                <span class="label">Date:</span> ${new Date().toLocaleDateString('en-IN')}
              </div>
              
              <div class="details-row">
                 <span class="label">ID:</span> #${complaintId}
              </div>
            </div>

            <p style="font-size: 14px; color: #666;">
              ${status.toLowerCase() === 'resolved'
          ? 'Since this issue is resolved, please verify it in your room.'
          : 'We are working on it.'}
            </p>

            <div class="footer">
              KLE Technological University - Hostel Management System<br>
              This is an automated notification.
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