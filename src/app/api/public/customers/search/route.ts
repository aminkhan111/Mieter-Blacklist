import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/models/Customer';
import ShareableLink from '@/models/ShareableLink';
import { ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    // Basic rate limiting - get client IP
    const clientIP = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    const { searchParams } = new URL(request.url);
    const linkId = searchParams.get('linkId');
    const query = searchParams.get('query');
    const searchType = searchParams.get('searchType') || 'all';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 20); // Max 20 results for public access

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

    if (!shareableLink.permissions.canSearch) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Search permission not granted for this link' },
        { status: 403 }
      );
    }

    // Record access
    shareableLink.recordAccess().catch(console.error);

    // Build search query
    const searchQuery: Record<string, unknown> = {
      // Public searches should only show approved customers
      approvalStatus: 'approved'
    };

    if (query && query.trim()) {
      const searchTerm = query.trim();

      switch (searchType) {
        case 'name':
          searchQuery.fullName = { $regex: searchTerm, $options: 'i' };
          break;
        case 'mobile':
          searchQuery.mobileNumber = { $regex: searchTerm, $options: 'i' };
          break;
        case 'id':
          searchQuery.idNumber = { $regex: searchTerm, $options: 'i' };
          break;
        default: // 'all'
          searchQuery.$or = [
            { fullName: { $regex: searchTerm, $options: 'i' } },
            { mobileNumber: { $regex: searchTerm, $options: 'i' } },
            { idNumber: { $regex: searchTerm, $options: 'i' } }
          ];
      }
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute search
    const customers = await Customer.find(searchQuery)
      .populate('createdBy', 'username email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Customer.countDocuments(searchQuery);

    // Format response (exclude sensitive data)
    const formattedCustomers = customers.map(customer => ({
      _id: customer._id.toString(),
      fullName: customer.fullName,
      mobileNumber: customer.mobileNumber,
      idNumber: customer.idNumber,
      photoUrl: customer.photoUrl,
      photoUrls: customer.photoUrls || [],
      credibility: customer.credibility,
      notes: customer.notes,
      createdAt: customer.createdAt,
      createdBy: {
        username: customer.createdBy.username,
        email: customer.createdBy.email,
        role: customer.createdBy.role
      }
    }));

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Search completed successfully',
      data: {
        customers: formattedCustomers,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        },
        linkInfo: {
          name: shareableLink.name,
          description: shareableLink.description,
          permissions: shareableLink.permissions
        }
      }
    });

  } catch (error) {
    console.error('Public customer search error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
