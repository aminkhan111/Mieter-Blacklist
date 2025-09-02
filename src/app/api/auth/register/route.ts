import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { verifyToken, extractTokenFromHeader, canCreateUser } from '@/lib/auth';
import { sendEmail, generatePasswordResetEmail } from '@/lib/email';
import { AuthResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    // Extract and verify JWT token
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader || undefined);

    if (!token) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Authorization token required' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const { email, companyName, role } = await request.json();

    // Validate input
    if (!email || !companyName || !role) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'E-Mail, Firmenname und Rolle sind erforderlich' },
        { status: 400 }
      );
    }

    // Check if creator has permission to create this role
    if (!canCreateUser(decoded.role, role)) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Insufficient permissions to create this user role' },
        { status: 403 }
      );
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Benutzer mit dieser E-Mail-Adresse existiert bereits' },
        { status: 409 }
      );
    }

    // Create new user without password (will be set via email link)
    // Don't include username field at all to avoid null duplicate key issues
    const newUser = new User({
      email,
      companyName,
      role,
      isActive: false // User must set password to activate account
    });

    // Generate password reset token
    const resetToken = newUser.generatePasswordResetToken();
    await newUser.save();

    // Send password setup email
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const emailOptions = generatePasswordResetEmail(email, companyName, resetToken, baseUrl);

    const emailSent = await sendEmail(emailOptions);

    if (!emailSent) {
      // If email fails, we should still create the user but warn the admin
      console.error('Failed to send password setup email to:', email);
    }

    // Return success response
    return NextResponse.json<AuthResponse>({
      success: true,
      message: emailSent
        ? 'Benutzer erfolgreich erstellt. Eine E-Mail mit Anweisungen zum Festlegen des Passworts wurde gesendet.'
        : 'Benutzer erstellt, aber E-Mail konnte nicht gesendet werden. Bitte kontaktieren Sie den Benutzer manuell.',
      user: {
        _id: newUser._id.toString(),
        username: newUser.username || '',
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt
      }
    });

  } catch (error: unknown) {
    console.error('Registration error:', error);

    // Log more details about the error
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }

    // Handle validation errors
    if (error && typeof error === 'object' && 'name' in error && error.name === 'ValidationError') {
      const validationError = error as unknown as { errors: Record<string, { message: string }> };
      const messages = Object.values(validationError.errors).map((err) => err.message);
      return NextResponse.json<AuthResponse>(
        { success: false, message: messages.join(', ') },
        { status: 400 }
      );
    }

    // Return more specific error message
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json<AuthResponse>(
      { success: false, message: `Fehler beim Erstellen des Benutzers: ${errorMessage}` },
      { status: 500 }
    );
  }
}
