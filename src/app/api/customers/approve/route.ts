import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { verifyToken, extractTokenFromHeader, hasPermission } from '@/lib/auth';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    // Extract and verify token
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader || undefined);

    if (!token) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'No token provided' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }

    // Check permissions (only admin and superadmin can approve customers)
    if (!hasPermission(decoded.role, ['superadmin', 'admin'])) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Insufficient permissions. Only admins can approve customers.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { customerId, action, rejectionReason } = body;

    // Validate required fields
    if (!customerId || !action) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Customer ID and action are required' },
        { status: 400 }
      );
    }

    // Validate action
    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Action must be either "approve" or "reject"' },
        { status: 400 }
      );
    }

    // If rejecting, require rejection reason
    if (action === 'reject' && (!rejectionReason || rejectionReason.trim().length === 0)) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Rejection reason is required when rejecting a customer' },
        { status: 400 }
      );
    }

    // Find the customer
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Customer not found' },
        { status: 404 }
      );
    }

    // Check if customer is in pending status
    if (customer.approvalStatus !== 'pending') {
      return NextResponse.json<ApiResponse>(
        { success: false, message: `Customer is already ${customer.approvalStatus}` },
        { status: 400 }
      );
    }

    // Update customer approval status
    if (action === 'approve') {
      customer.approvalStatus = 'approved';
      customer.approvedBy = decoded.userId;
      customer.approvedAt = new Date();
      customer.rejectionReason = undefined; // Clear any previous rejection reason
    } else {
      customer.approvalStatus = 'rejected';
      customer.approvedBy = decoded.userId;
      customer.approvedAt = new Date();
      customer.rejectionReason = rejectionReason.trim();
    }

    await customer.save();

    const actionMessage = action === 'approve' ? 'approved' : 'rejected';
    return NextResponse.json<ApiResponse>({
      success: true,
      message: `Customer ${actionMessage} successfully`,
      data: {
        _id: customer._id.toString(),
        fullName: customer.fullName,
        approvalStatus: customer.approvalStatus,
        approvedBy: customer.approvedBy?.toString(),
        approvedAt: customer.approvedAt,
        rejectionReason: customer.rejectionReason
      }
    });

  } catch (error: unknown) {
    console.error('Customer approval error:', error);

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
