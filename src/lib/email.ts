import nodemailer from 'nodemailer';

// Email configuration
const EMAIL_HOST = process.env.EMAIL_HOST || 'smtp.gmail.com';
const EMAIL_PORT = parseInt(process.env.EMAIL_PORT || '587');
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const EMAIL_FROM = process.env.EMAIL_FROM || EMAIL_USER;

if (!EMAIL_USER || !EMAIL_PASS) {
  console.warn('Email configuration missing. Email functionality will not work.');
}

// Create transporter
const transporter = nodemailer.createTransport({
  host: EMAIL_HOST,
  port: EMAIL_PORT,
  secure: EMAIL_PORT === 465, // true for 465, false for other ports
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    if (!EMAIL_USER || !EMAIL_PASS) {
      console.error('Email configuration missing');
      return false;
    }

    const mailOptions = {
      from: EMAIL_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${options.to}`);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

export function generatePasswordResetEmail(
  email: string,
  companyName: string,
  resetToken: string,
  baseUrl: string
): EmailOptions {
  const resetUrl = `${baseUrl}/set-password?token=${resetToken}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Passwort festlegen - Mieter-Blacklist</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #4f46e5; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background-color: #f9f9f9; }
        .button { 
          display: inline-block; 
          background-color: #4f46e5; 
          color: white; 
          padding: 12px 24px; 
          text-decoration: none; 
          border-radius: 5px; 
          margin: 20px 0; 
        }
        .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🇩🇪 Mieter-Blacklist</h1>
        </div>
        <div class="content">
          <h2>Willkommen bei der Schlechten Kunden Datenbank!</h2>
          <p>Hallo,</p>
          <p>Ein Administrator hat ein Konto für Sie in der Schlechten Kunden Datenbank erstellt.</p>
          <p><strong>Unternehmen:</strong> ${companyName}</p>
          <p><strong>E-Mail:</strong> ${email}</p>
          <p>Um Ihr Konto zu aktivieren, klicken Sie bitte auf den folgenden Link und legen Sie Ihr Passwort fest:</p>
          <a href="${resetUrl}" class="button">Passwort festlegen</a>
          <p>Oder kopieren Sie diesen Link in Ihren Browser:</p>
          <p style="word-break: break-all; background-color: #e5e7eb; padding: 10px; border-radius: 5px;">
            ${resetUrl}
          </p>
          <p><strong>Wichtige Hinweise:</strong></p>
          <ul>
            <li>Dieser Link ist 24 Stunden gültig</li>
            <li>Nach dem Festlegen des Passworts können Sie sich mit Ihrer E-Mail-Adresse anmelden</li>
            <li>Bewahren Sie Ihre Anmeldedaten sicher auf</li>
          </ul>
          <p>Bei Fragen wenden Sie sich bitte an Ihren Administrator.</p>
        </div>
        <div class="footer">
          <p>Diese E-Mail wurde automatisch generiert. Bitte antworten Sie nicht auf diese E-Mail.</p>
          <p>&copy; 2025 Mieter-Blacklist System</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
    Willkommen bei der Schlechten Kunden Datenbank!
    
    Ein Administrator hat ein Konto für Sie erstellt.
    Unternehmen: ${companyName}
    E-Mail: ${email}
    
    Um Ihr Konto zu aktivieren, besuchen Sie bitte diesen Link:
    ${resetUrl}
    
    Dieser Link ist 24 Stunden gültig.
    
    Bei Fragen wenden Sie sich bitte an Ihren Administrator.
  `;

  return {
    to: email,
    subject: 'Konto erstellt - Passwort festlegen erforderlich',
    html,
    text,
  };
}
