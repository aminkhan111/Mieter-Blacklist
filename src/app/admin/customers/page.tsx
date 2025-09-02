'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

interface Customer {
  _id: string;
  fullName: string;
  mobileNumber: string;
  idNumber: string;
  photoUrl: string;
  photoUrls?: string[];
  credibility: 'Bad';
  notes: string;
  createdBy: {
    _id: string;
    username: string;
    email: string;
    role: string;
  };
  createdAt: Date;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  approvedBy?: {
    _id: string;
    username: string;
    email: string;
    role: string;
  };
  approvedAt?: Date;
  rejectionReason?: string;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

interface ApiResponse {
  success: boolean;
  message: string;
  data?: {
    customers: Customer[];
    pagination: PaginationInfo;
    filter: {
      status: string;
    };
  };
}

export default function AdminCustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchCustomers = async (page = 1, status = statusFilter) => {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch(`/api/customers/pending?page=${page}&limit=10&status=${status}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data: ApiResponse = await response.json();

      if (data.success && data.data) {
        setCustomers(data.data.customers);
        setPagination(data.data.pagination);
        setCurrentPage(page);
      } else {
        setError(data.message);
        if (response.status === 401) {
          localStorage.removeItem('token');
          router.push('/login');
        }
      }
    } catch {
      setError('An error occurred while fetching customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers(1, statusFilter);
  }, [statusFilter]);

  const handleStatusFilterChange = (newStatus: string) => {
    setStatusFilter(newStatus);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    fetchCustomers(page, statusFilter);
  };

  const openCustomerModal = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowModal(true);
    setRejectionReason('');
  };

  const closeCustomerModal = () => {
    setSelectedCustomer(null);
    setShowModal(false);
    setRejectionReason('');
  };

  const handleCustomerAction = async (action: 'approve' | 'reject') => {
    if (!selectedCustomer) return;

    if (action === 'reject' && !rejectionReason.trim()) {
      setError('Rejection reason is required');
      return;
    }

    setActionLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        router.push('/login');
        return;
      }

      const response = await fetch('/api/customers/approve', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerId: selectedCustomer._id,
          action,
          rejectionReason: action === 'reject' ? rejectionReason.trim() : undefined,
        }),
      });

      const data: ApiResponse = await response.json();

      if (data.success) {
        closeCustomerModal();
        fetchCustomers(currentPage, statusFilter); // Refresh the list
      } else {
        setError(data.message);
      }
    } catch {
      setError('An error occurred while processing the request');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Pending</span>;
      case 'approved':
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Approved</span>;
      case 'rejected':
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Rejected</span>;
      default:
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <h1 className="text-3xl font-bold text-gray-900">Customer Management</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link
                href="/dashboard"
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Filter */}
        <div className="mb-6">
          <div className="flex space-x-4">
            {['pending', 'approved', 'rejected', 'all'].map((status) => (
              <button
                key={status}
                onClick={() => handleStatusFilterChange(status)}
                className={`px-4 py-2 rounded-md text-sm font-medium ${
                  statusFilter === status
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="text-center py-8">
            <div className="text-lg">Loading customers...</div>
          </div>
        ) : (
          <>
            {/* Customers List */}
            <div className="bg-white shadow overflow-hidden sm:rounded-md">
              <div className="px-4 py-5 sm:px-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  {statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)} Customers
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-gray-500">
                  {pagination ? `${pagination.total} total customers` : ''}
                </p>
              </div>

              {customers.length === 0 ? (
                <div className="px-6 py-8 text-center">
                  <p className="text-gray-500">No customers found for the selected status.</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {customers.map((customer) => (
                    <li
                      key={customer._id}
                      className="px-6 py-4 hover:bg-gray-50 cursor-pointer"
                      onClick={() => openCustomerModal(customer)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0">
                            <Image
                              src={customer.photoUrl}
                              alt={customer.fullName}
                              width={48}
                              height={48}
                              className="rounded-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{customer.fullName}</p>
                            <p className="text-sm text-gray-500">{customer.mobileNumber}</p>
                            <p className="text-sm text-gray-500">ID: {customer.idNumber}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4">
                          {getStatusBadge(customer.approvalStatus)}
                          <div className="text-sm text-gray-500">
                            <p>Created by: {customer.createdBy.username}</p>
                            <p>{new Date(customer.createdAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Pagination */}
            {pagination && pagination.pages > 1 && (
              <div className="mt-6 flex justify-between items-center">
                <div className="text-sm text-gray-700">
                  Showing page {pagination.page} of {pagination.pages} ({pagination.total} total)
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={!pagination.hasPrevPage}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={!pagination.hasNextPage}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Customer Detail Modal */}
      {showModal && selectedCustomer && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              {/* Modal Header */}
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Customer Details</h3>
                <button
                  onClick={closeCustomerModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <span className="sr-only">Close</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Customer Information */}
              <div className="space-y-4">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <Image
                      src={selectedCustomer.photoUrl}
                      alt={selectedCustomer.fullName}
                      width={80}
                      height={80}
                      className="rounded-lg object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-medium text-gray-900">{selectedCustomer.fullName}</h4>
                    <p className="text-sm text-gray-600">Mobile: {selectedCustomer.mobileNumber}</p>
                    <p className="text-sm text-gray-600">ID: {selectedCustomer.idNumber}</p>
                    <div className="mt-2">{getStatusBadge(selectedCustomer.approvalStatus)}</div>
                  </div>
                </div>

                <div>
                  <h5 className="text-sm font-medium text-gray-900 mb-2">Notes:</h5>
                  <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">{selectedCustomer.notes}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-900">Created by:</span>
                    <p className="text-gray-600">{selectedCustomer.createdBy.username} ({selectedCustomer.createdBy.role})</p>
                  </div>
                  <div>
                    <span className="font-medium text-gray-900">Created at:</span>
                    <p className="text-gray-600">{new Date(selectedCustomer.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                {selectedCustomer.approvedBy && (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-900">Approved/Rejected by:</span>
                      <p className="text-gray-600">{selectedCustomer.approvedBy.username} ({selectedCustomer.approvedBy.role})</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-900">Action date:</span>
                      <p className="text-gray-600">{selectedCustomer.approvedAt ? new Date(selectedCustomer.approvedAt).toLocaleString() : 'N/A'}</p>
                    </div>
                  </div>
                )}

                {selectedCustomer.rejectionReason && (
                  <div>
                    <h5 className="text-sm font-medium text-gray-900 mb-2">Rejection Reason:</h5>
                    <p className="text-sm text-red-600 bg-red-50 p-3 rounded-md">{selectedCustomer.rejectionReason}</p>
                  </div>
                )}

                {/* Action Buttons for Pending Customers */}
                {selectedCustomer.approvalStatus === 'pending' && (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="rejectionReason" className="block text-sm font-medium text-gray-700 mb-2">
                        Rejection Reason (required if rejecting):
                      </label>
                      <textarea
                        id="rejectionReason"
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                        placeholder="Enter reason for rejection..."
                      />
                    </div>

                    <div className="flex justify-end space-x-3">
                      <button
                        onClick={() => handleCustomerAction('reject')}
                        disabled={actionLoading}
                        className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {actionLoading ? 'Processing...' : 'Reject'}
                      </button>
                      <button
                        onClick={() => handleCustomerAction('approve')}
                        disabled={actionLoading}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {actionLoading ? 'Processing...' : 'Approve'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
