import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    console.log('=== DEBUG LOGIN ROUTE CALLED ===');

    // Step 1: Check environment variables
    const envCheck = {
      MONGODB_URI: process.env.MONGODB_URI ? 'SET' : 'NOT SET',
      JWT_SECRET: process.env.JWT_SECRET ? 'SET' : 'NOT SET',
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET ? 'SET' : 'NOT SET',
      NEXTAUTH_URL: process.env.NEXTAUTH_URL || 'NOT SET',
      NODE_ENV: process.env.NODE_ENV || 'NOT SET'
    };

    console.log('Environment variables:', envCheck);
    
    // Try to parse request body
    let body;
    try {
      body = await request.json();
      console.log('Request body parsed successfully:', { username: body.username, hasPassword: !!body.password });
    } catch (parseError) {
      console.error('Failed to parse request body:', parseError);
      return NextResponse.json({
        success: false,
        message: 'Invalid JSON in request body',
        error: parseError instanceof Error ? parseError.message : 'Unknown parse error'
      }, { status: 400 });
    }
    
    // Try to import and connect to database
    try {
      const connectDB = (await import('@/lib/mongodb')).default;
      console.log('MongoDB module imported successfully');
      
      await connectDB();
      console.log('Database connected successfully');
    } catch (dbError) {
      console.error('Database connection error:', dbError);
      return NextResponse.json({
        success: false,
        message: 'Database connection failed',
        error: dbError instanceof Error ? dbError.message : 'Unknown database error'
      }, { status: 500 });
    }
    
    // Try to import User model
    try {
      const User = (await import('@/models/User')).default;
      console.log('User model imported successfully');
      
      const userCount = await User.countDocuments();
      console.log('User count:', userCount);
    } catch (modelError) {
      console.error('User model error:', modelError);
      return NextResponse.json({
        success: false,
        message: 'User model error',
        error: modelError instanceof Error ? modelError.message : 'Unknown model error'
      }, { status: 500 });
    }
    
    return NextResponse.json({
      success: true,
      message: 'Debug successful',
      env: envCheck,
      body: { username: body.username, hasPassword: !!body.password }
    });
    
  } catch (error) {
    console.error('Debug login error:', error);
    return NextResponse.json({
      success: false,
      message: 'Debug failed',
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 });
  }
}
