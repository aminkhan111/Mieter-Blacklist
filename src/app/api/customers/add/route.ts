import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { verifyToken, extractTokenFromHeader, hasPermission } from '@/lib/auth';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    // Extract and verify JWT token
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader || undefined);

    if (!token) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Authorization token required' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Check permissions (all roles can add customers)
    if (!hasPermission(decoded.role, ['superadmin', 'admin', 'company'])) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Parse form data
    const formData = await request.formData();
    const fullName = formData.get('fullName') as string;
    const mobileNumber = formData.get('mobileNumber') as string;
    const idNumber = formData.get('idNumber') as string;
    const notes = formData.get('notes') as string;
    const photoCount = parseInt(formData.get('photoCount') as string) || 0;

    // Validate required fields
    if (!fullName || !mobileNumber || !idNumber || !notes) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'All fields are required' },
        { status: 400 }
      );
    }

    // Validate photos
    if (photoCount === 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'At least one photo is required' },
        { status: 400 }
      );
    }

    // Collect and validate all photos
    const photos: File[] = [];
    for (let i = 0; i < photoCount; i++) {
      const photo = formData.get(`photo${i}`) as File;
      if (!photo) {
        return NextResponse.json<ApiResponse>(
          { success: false, message: `Photo ${i + 1} is missing` },
          { status: 400 }
        );
      }

      // Validate file type
      if (!photo.type.startsWith('image/')) {
        return NextResponse.json<ApiResponse>(
          { success: false, message: `Photo ${i + 1} is not a valid image file` },
          { status: 400 }
        );
      }

      photos.push(photo);
    }

    // Check if customer already exists
    const existingCustomer = await Customer.findOne({
      $or: [{ mobileNumber }, { idNumber }]
    });

    if (existingCustomer) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Customer with this mobile number or ID already exists' },
        { status: 409 }
      );
    }

    // Upload all photos to Cloudinary
    const photoUrls: string[] = [];
    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      const bytes = await photo.arrayBuffer();
      const buffer = Buffer.from(bytes);

      try {
        const uploadResult = await uploadToCloudinary(buffer, photo.name);
        photoUrls.push(uploadResult.secure_url);
      } catch (error) {
        return NextResponse.json<ApiResponse>(
          { success: false, message: `Failed to upload photo ${i + 1}` },
          { status: 500 }
        );
      }
    }

    // Determine approval status based on user role
    const isCompanyUser = decoded.role === 'company';
    const approvalStatus = isCompanyUser ? 'pending' : 'approved';
    const approvedBy = isCompanyUser ? undefined : decoded.userId;
    const approvedAt = isCompanyUser ? undefined : new Date();

    // Create customer record
    const newCustomer = new Customer({
      fullName,
      mobileNumber,
      idNumber,
      photoUrl: photoUrls[0], // Keep the first photo as the main photo for backward compatibility
      photoUrls: photoUrls, // Store all photo URLs
      credibility: 'Bad',
      notes,
      createdBy: decoded.userId,
      approvalStatus,
      approvedBy,
      approvedAt
    });

    await newCustomer.save();

    // Customize success message based on approval status
    const successMessage = isCompanyUser
      ? 'Customer submitted successfully and is pending admin approval'
      : 'Customer added and approved successfully';

    return NextResponse.json<ApiResponse>({
      success: true,
      message: successMessage,
      data: {
        _id: newCustomer._id.toString(),
        fullName: newCustomer.fullName,
        mobileNumber: newCustomer.mobileNumber,
        idNumber: newCustomer.idNumber,
        photoUrl: newCustomer.photoUrl,
        photoUrls: newCustomer.photoUrls || [], // Include photoUrls in response
        credibility: newCustomer.credibility,
        notes: newCustomer.notes,
        createdAt: newCustomer.createdAt,
        approvalStatus: newCustomer.approvalStatus,
        approvedBy: newCustomer.approvedBy?.toString(),
        approvedAt: newCustomer.approvedAt
      }
    });

  } catch (error: unknown) {
    console.error('Add customer error:', error);

    // Handle validation errors
    if (error && typeof error === 'object' && 'name' in error && error.name === 'ValidationError') {
      const validationError = error as unknown as { errors: Record<string, { message: string }> };
      const messages = Object.values(validationError.errors).map((err) => err.message);
      return NextResponse.json<ApiResponse>(
        { success: false, message: messages.join(', ') },
        { status: 400 }
      );
    }

    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
