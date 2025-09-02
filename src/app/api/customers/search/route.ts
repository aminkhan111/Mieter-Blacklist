import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { verifyToken, extractTokenFromHeader, hasPermission } from '@/lib/auth';
import { ApiResponse } from '@/types';

interface PopulatedCustomer {
  _id: unknown;
  fullName: string;
  mobileNumber: string;
  idNumber: string;
  photoUrl: string;
  photoUrls?: string[]; // Array of photo URLs for multiple photos
  credibility: string;
  notes: string;
  createdBy: {
    _id: unknown;
    username: string;
    email: string;
    role: string;
  };
  createdAt: Date;
  approvalStatus: string;
  approvedBy?: {
    _id: unknown;
    username: string;
    email: string;
    role: string;
  };
  approvedAt?: Date;
  rejectionReason?: string;
}

export async function GET(request: NextRequest) {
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

    // Check permissions (all roles can search customers)
    if (!hasPermission(decoded.role, ['superadmin', 'admin', 'company'])) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Get search parameters
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('query') || '';
    const searchType = searchParams.get('searchType') || 'all';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    // Build search filter
    let searchFilter: Record<string, unknown> = {};

    // Filter by approval status based on user role
    if (decoded.role === 'company') {
      // Company users can only see approved customers and their own pending customers
      searchFilter.$or = [
        { approvalStatus: 'approved' },
        {
          approvalStatus: 'pending',
          createdBy: decoded.userId
        }
      ];
    } else {
      // Admin and superadmin can see all customers
      // But by default, show only approved customers unless specifically searching for pending/rejected
      const statusFilter = searchParams.get('approvalStatus');
      if (statusFilter && ['pending', 'approved', 'rejected'].includes(statusFilter)) {
        searchFilter.approvalStatus = statusFilter;
      } else {
        searchFilter.approvalStatus = 'approved'; // Default to approved only
      }
    }

    if (query) {
      const textSearchFilter = (() => {
        switch (searchType) {
          case 'name':
            return { fullName: { $regex: query, $options: 'i' } };
          case 'mobile':
            return { mobileNumber: { $regex: query, $options: 'i' } };
          case 'id':
            return { idNumber: { $regex: query, $options: 'i' } };
          default: // 'all'
            return {
              $or: [
                { fullName: { $regex: query, $options: 'i' } },
                { mobileNumber: { $regex: query, $options: 'i' } },
                { idNumber: { $regex: query, $options: 'i' } }
              ]
            };
        }
      })();

      // Combine approval status filter with text search
      if (searchFilter.$or && decoded.role === 'company') {
        // For company users, we need to combine the approval status OR with text search
        searchFilter = {
          $and: [
            { $or: searchFilter.$or }, // approval status filter
            textSearchFilter // text search filter
          ]
        };
      } else {
        // For admin/superadmin, combine approval status AND text search
        searchFilter = {
          ...searchFilter,
          ...textSearchFilter
        };
      }
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute search with pagination
    const [customers, totalCount] = await Promise.all([
      Customer.find(searchFilter)
        .populate('createdBy', 'username email role')
        .populate('approvedBy', 'username email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Customer.countDocuments(searchFilter)
    ]);

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Search completed successfully',
      data: {
        customers: (customers as unknown as PopulatedCustomer[]).map((customer) => ({
          _id: (customer._id as { toString(): string }).toString(),
          fullName: customer.fullName,
          mobileNumber: customer.mobileNumber,
          idNumber: customer.idNumber,
          photoUrl: customer.photoUrl,
          photoUrls: customer.photoUrls || [], // Include photoUrls array
          credibility: customer.credibility,
          notes: customer.notes,
          createdBy: {
            _id: (customer.createdBy._id as { toString(): string }).toString(),
            username: customer.createdBy.username,
            email: customer.createdBy.email,
            role: customer.createdBy.role
          },
          createdAt: customer.createdAt,
          approvalStatus: customer.approvalStatus,
          approvedBy: customer.approvedBy ? {
            _id: (customer.approvedBy._id as { toString(): string }).toString(),
            username: customer.approvedBy.username,
            email: customer.approvedBy.email,
            role: customer.approvedBy.role
          } : undefined,
          approvedAt: customer.approvedAt,
          rejectionReason: customer.rejectionReason
        })),
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNextPage,
          hasPrevPage,
          limit
        }
      }
    });

  } catch (error) {
    console.error('Search customers error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
