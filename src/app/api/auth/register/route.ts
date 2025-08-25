import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { verifyToken, extractTokenFromHeader, canCreateUser } from '@/lib/auth';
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

    const { username, email, password, role } = await request.json();

    // Validate input
    if (!username || !email || !password || !role) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'All fields are required' },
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
    const existingUser = await User.findOne({
      $or: [{ username }, { email }]
    });

    if (existingUser) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'User with this username or email already exists' },
        { status: 409 }
      );
    }

    // Create new user
    const newUser = new User({
      username,
      email,
      password,
      role
    });

    await newUser.save();

    // Return success response (without password)
    return NextResponse.json<AuthResponse>({
      success: true,
      message: 'User created successfully',
      user: {
        _id: newUser._id.toString(),
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        createdAt: newUser.createdAt
      }
    });

  } catch (error: unknown) {
    console.error('Registration error:', error);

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
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
