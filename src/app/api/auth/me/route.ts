import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { AuthResponse } from '@/types';

export async function GET(request: NextRequest) {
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

    // Find user in database
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      return NextResponse.json<AuthResponse>(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Return user details
    return NextResponse.json<AuthResponse>({
      success: true,
      message: 'User details retrieved successfully',
      user: {
        _id: user._id.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json<AuthResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
