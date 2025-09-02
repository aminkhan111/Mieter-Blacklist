import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { generateToken } from '@/lib/auth';
import { AuthResponse } from '@/types';

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': process.env.NODE_ENV === 'production'
    ? 'https://bad-customer-db.vercel.app'
    : 'http://localhost:3000',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
  'Access-Control-Allow-Credentials': 'true',
};

// Handle preflight OPTIONS request
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const { email, password } = await request.json();

    // Validate input
    if (!email || !password) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'E-Mail und Passwort sind erforderlich' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Find user by email only
    const user = await User.findOne({ email });

    if (!user) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Ungültige Anmeldedaten' },
        { status: 401, headers: corsHeaders }
      );
    }

    // Check if account is active (skip check for superadmin)
    if (!user.isActive && user.role !== 'superadmin') {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Konto ist nicht aktiviert. Bitte überprüfen Sie Ihre E-Mails für Aktivierungsanweisungen.' },
        { status: 401, headers: corsHeaders }
      );
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'Ungültige Anmeldedaten' },
        { status: 401, headers: corsHeaders }
      );
    }

    // Generate JWT token
    const token = generateToken({
      userId: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role
    });

    // Return success response
    // Create response with token
    const response = NextResponse.json<AuthResponse>({
      success: true,
      message: 'Anmeldung erfolgreich',
      token,
      user: {
        _id: user._id.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }
    }, { headers: corsHeaders });

    // Set cookie on server side for middleware
    response.cookies.set('token', token, {
      httpOnly: false, // Allow client-side access
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    });

    return response;

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json<AuthResponse>(
      { success: false, message: 'Interner Serverfehler' },
      { status: 500, headers: corsHeaders }
    );
  }
}
