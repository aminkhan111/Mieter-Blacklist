import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { AuthResponse } from '@/types';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const { token, password } = await request.json();

    // Validate input
    if (!token || !password) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Token und Passwort sind erforderlich' },
        { status: 400 }
      );
    }

    // Validate password strength
    if (password.length < 6) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Passwort muss mindestens 6 Zeichen lang sein' },
        { status: 400 }
      );
    }

    // Hash the token to compare with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find user with valid reset token
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() }
    });

    if (!user) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Ungültiger oder abgelaufener Token' },
        { status: 400 }
      );
    }

    // Set the password and activate the account
    user.password = password;
    user.isActive = true;
    user.clearPasswordResetToken();
    
    await user.save();

    return NextResponse.json<AuthResponse>({
      success: true,
      message: 'Passwort erfolgreich festgelegt. Sie können sich jetzt anmelden.'
    });

  } catch (error: unknown) {
    console.error('Set password error:', error);

    // Handle validation errors
    if (error && typeof error === 'object' && 'name' in error && error.name === 'ValidationError') {
      const validationError = error as unknown as { errors: Record<string, { message: string }> };
      const messages = Object.values(validationError.errors).map((err) => err.message);
      return NextResponse.json<AuthResponse>(
        { success: false, message: messages.join(', ') },
        { status: 400 }
      );
    }

    return NextResponse.json<AuthResponse>(
      { success: false, message: 'Interner Serverfehler' },
      { status: 500 }
    );
  }
}

// GET endpoint to verify token validity
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Token ist erforderlich' },
        { status: 400 }
      );
    }

    // Hash the token to compare with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find user with valid reset token
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() }
    });

    if (!user) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Ungültiger oder abgelaufener Token' },
        { status: 400 }
      );
    }

    return NextResponse.json<AuthResponse>({
      success: true,
      message: 'Token ist gültig',
      user: {
        _id: user._id.toString(),
        email: user.email,
        companyName: user.companyName || '',
        role: user.role,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('Token verification error:', error);
    return NextResponse.json<AuthResponse>(
      { success: false, message: 'Interner Serverfehler' },
      { status: 500 }
    );
  }
}
