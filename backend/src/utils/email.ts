import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

// Create transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD, // Use App Password, not regular password
  },
});

// Generate OTP
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Generate random alphanumeric username
export const generateUsername = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Send OTP email
export const sendOTPEmail = async (email: string, otp: string, isNewUser: boolean = false): Promise<boolean> => {
  try {
    const subject = isNewUser 
      ? 'Welcome to SwipeAlpha - Verify Your Email' 
      : 'SwipeAlpha Login - Your OTP Code';

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #9b87f5 0%, #6c5ce7 100%); padding: 30px; border-radius: 10px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">SwipeAlpha</h1>
          <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">TikTok for Crypto Trading</p>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; margin-top: 20px;">
          <h2 style="color: #333; margin: 0 0 20px 0; font-size: 24px;">
            ${isNewUser ? 'Welcome to SwipeAlpha!' : 'Login to SwipeAlpha'}
          </h2>
          
          <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
            ${isNewUser 
              ? 'Thank you for joining SwipeAlpha! Please verify your email address to complete your registration.'
              : 'Use the following OTP code to login to your SwipeAlpha account.'
            }
          </p>
          
          <div style="background: #9b87f5; color: white; padding: 20px; border-radius: 8px; text-align: center; margin: 30px 0;">
            <h3 style="margin: 0; font-size: 32px; letter-spacing: 5px; font-weight: bold;">${otp}</h3>
            <p style="margin: 10px 0 0 0; font-size: 14px;">Your verification code</p>
          </div>
          
          <p style="color: #666; font-size: 14px; line-height: 1.6;">
            <strong>Important:</strong> This code will expire in 10 minutes. Do not share this code with anyone.
          </p>
          
          ${isNewUser ? `
            <div style="background: #e8f5e8; border: 1px solid #4caf50; padding: 15px; border-radius: 8px; margin-top: 20px;">
              <p style="color: #2e7d32; margin: 0; font-size: 14px;">
                <strong>Next Steps:</strong> After verification, you can customize your profile, start following traders, and begin your crypto trading journey!
              </p>
            </div>
          ` : ''}
        </div>
        
        <div style="text-align: center; margin-top: 30px; color: #999; font-size: 12px;">
          <p>If you didn't request this code, please ignore this email.</p>
          <p>&copy; 2024 SwipeAlpha. All rights reserved.</p>
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"SwipeAlpha" <${process.env.GMAIL_USER}>`,
      to: email,
      subject,
      html,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Email sending failed:', error);
    return false;
  }
};

// Send notification email
export const sendNotificationEmail = async (
  email: string, 
  subject: string, 
  message: string,
  actionUrl?: string
): Promise<boolean> => {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #9b87f5 0%, #6c5ce7 100%); padding: 30px; border-radius: 10px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">SwipeAlpha</h1>
          <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">TikTok for Crypto Trading</p>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; margin-top: 20px;">
          <h2 style="color: #333; margin: 0 0 20px 0; font-size: 24px;">${subject}</h2>
          
          <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
            ${message}
          </p>
          
          ${actionUrl ? `
            <div style="text-align: center; margin: 30px 0;">
              <a href="${actionUrl}" style="background: #9b87f5; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
                View Details
              </a>
            </div>
          ` : ''}
        </div>
        
        <div style="text-align: center; margin-top: 30px; color: #999; font-size: 12px;">
          <p>&copy; 2024 SwipeAlpha. All rights reserved.</p>
        </div>
      </div>
    `;

    const mailOptions = {
      from: `"SwipeAlpha" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: `SwipeAlpha - ${subject}`,
      html,
    };

    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Notification email sending failed:', error);
    return false;
  }
};

export default transporter;
