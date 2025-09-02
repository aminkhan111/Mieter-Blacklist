import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/models/Customer';
import ShareableLink from '@/models/ShareableLink';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    // Basic rate limiting - get client IP
    const clientIP = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    // Parse form data
    const formData = await request.formData();
    const linkId = formData.get('linkId') as string;
    const fullName = formData.get('fullName') as string;
    const mobileNumber = formData.get('mobileNumber') as string;
    const idNumber = formData.get('idNumber') as string;
    const notes = formData.get('notes') as string;
    const photoCount = parseInt(formData.get('photoCount') as string) || 0;

    // Validate linkId
    if (!linkId) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Link ID is required' },
        { status: 400 }
      );
    }

    // Find and validate the shareable link
    const shareableLink = await ShareableLink.findOne({ linkId });

    if (!shareableLink) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Invalid shareable link' },
        { status: 404 }
      );
    }

    if (!shareableLink.isValid()) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'This shareable link has expired or is no longer active' },
        { status: 410 }
      );
    }

    if (!shareableLink.permissions.canAdd) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Add permission not granted for this link' },
        { status: 403 }
      );
    }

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

    // Extract photos from form data
    const photos: File[] = [];
    for (let i = 0; i < photoCount; i++) {
      const photo = formData.get(`photo${i}`) as File;
      if (photo && photo.size > 0) {
        photos.push(photo);
      }
    }

    if (photos.length === 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'No valid photos found' },
        { status: 400 }
      );
    }

    // Validate photo count (max 5 for public submissions)
    if (photos.length > 5) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Maximum 5 photos allowed' },
        { status: 400 }
      );
    }

    // Validate photo sizes (max 5MB each for public submissions)
    for (let i = 0; i < photos.length; i++) {
      if (photos[i].size > 5 * 1024 * 1024) {
        return NextResponse.json<ApiResponse>(
          { success: false, message: `Photo ${i + 1} is too large. Maximum size is 5MB.` },
          { status: 400 }
        );
      }
    }

    // Check for existing customer
    const existingCustomer = await Customer.findOne({
      $or: [
        { mobileNumber },
        { idNumber }
      ]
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

    // Create customer record (use the link creator as the createdBy)
    // Public submissions always require approval regardless of link creator role
    const newCustomer = new Customer({
      fullName,
      mobileNumber,
      idNumber,
      photoUrl: photoUrls[0], // Keep the first photo as the main photo for backward compatibility
      photoUrls: photoUrls, // Store all photo URLs
      credibility: 'Bad',
      notes: `${notes}\n\n[Added via shareable link: ${shareableLink.name}]`,
      createdBy: shareableLink.createdBy, // Use the link creator as the owner
      approvalStatus: 'pending' // Public submissions always require approval
    });

    await newCustomer.save();

    // Record access
    shareableLink.recordAccess().catch(console.error);

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Customer submitted successfully and is pending admin approval',
      data: {
        _id: newCustomer._id.toString(),
        fullName: newCustomer.fullName,
        mobileNumber: newCustomer.mobileNumber,
        idNumber: newCustomer.idNumber,
        photoUrl: newCustomer.photoUrl,
        photoUrls: newCustomer.photoUrls || [],
        credibility: newCustomer.credibility,
        notes: newCustomer.notes,
        createdAt: newCustomer.createdAt,
        approvalStatus: newCustomer.approvalStatus
      }
    });

  } catch (error) {
    console.error('Public customer add error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
