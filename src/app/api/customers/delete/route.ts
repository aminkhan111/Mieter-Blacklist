import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { verifyToken, extractTokenFromHeader, hasPermission } from '@/lib/auth';
import { ApiResponse } from '@/types';

export async function DELETE(request: NextRequest) {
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

    // Check permissions (admin and superadmin can delete customers)
    if (!hasPermission(decoded.role, ['superadmin', 'admin'])) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Insufficient permissions. Only admins can delete customers.' },
        { status: 403 }
      );
    }

    // Get customer ID from request body
    const { customerId } = await request.json();

    if (!customerId) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Find the customer first to check if it exists
    const customer = await Customer.findById(customerId);

    if (!customer) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Customer not found' },
        { status: 404 }
      );
    }

    // For company users, only allow deletion of customers they created
    if (decoded.role === 'company' && customer.createdBy.toString() !== decoded.userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'You can only delete customers you created' },
        { status: 403 }
      );
    }

    // Delete the customer
    await Customer.findByIdAndDelete(customerId);

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Customer deleted successfully',
      data: {
        deletedCustomerId: customerId,
        deletedCustomerName: customer.fullName
      }
    });

  } catch (error) {
    console.error('Delete customer error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
