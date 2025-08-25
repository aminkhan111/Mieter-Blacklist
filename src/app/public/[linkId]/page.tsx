'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { Customer } from '@/types';

interface SearchResults {
  customers: (Customer & { createdBy: { username: string; email: string; role: string } })[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  linkInfo: {
    name: string;
    description?: string;
    permissions: {
      canSearch: boolean;
      canAdd: boolean;
      canDelete: boolean;
    };
  };
}

interface LinkInfo {
  linkId: string;
  name: string;
  description?: string;
  permissions: {
    canSearch: boolean;
    canAdd: boolean;
    canDelete: boolean;
  };
  createdBy: {
    username: string;
    email: string;
  };
  createdAt: string;
}

export default function PublicCustomerPage() {
  const params = useParams();
  const linkId = Array.isArray(params.linkId) ? params.linkId[0] : params.linkId as string;

  const [linkInfo, setLinkInfo] = useState<LinkInfo | null>(null);
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState('all');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState<(Customer & { createdBy: { username: string; email: string; role: string } }) | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Image enlargement modal states
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const [enlargedImageIndex, setEnlargedImageIndex] = useState<number>(0);
  const [enlargedImageList, setEnlargedImageList] = useState<string[]>([]);

  // Add customer form states
  const [formData, setFormData] = useState({
    fullName: '',
    countryCode: '+49',
    mobileNumber: '',
    idNumber: '',
    notes: ''
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Country codes for mobile number
  const countryCodes = [
    { code: '+49', country: 'Germany', flag: '🇩🇪' },
    { code: '+1', country: 'USA/Canada', flag: '🇺🇸' },
    { code: '+44', country: 'UK', flag: '🇬🇧' },
    { code: '+33', country: 'France', flag: '🇫🇷' },
    { code: '+39', country: 'Italy', flag: '🇮🇹' },
    { code: '+34', country: 'Spain', flag: '🇪🇸' },
    { code: '+31', country: 'Netherlands', flag: '🇳🇱' },
    { code: '+41', country: 'Switzerland', flag: '🇨🇭' },
    { code: '+43', country: 'Austria', flag: '🇦🇹' },
    { code: '+32', country: 'Belgium', flag: '🇧🇪' }
  ];

  // Validate link on component mount
  useEffect(() => {
    const validateLink = async () => {
      try {
        const response = await fetch(`/api/shareable-links/${linkId}`);
        const data = await response.json();

        if (data.success) {
          setLinkInfo(data.data);
          // Auto-load all customers if search is allowed
          if (data.data.permissions.canSearch) {
            await fetchCustomers(1);
          }
        } else {
          setError(data.message);
        }
      } catch {
        setError('Failed to validate shareable link');
      }
    };

    if (linkId) {
      validateLink();
    }
  }, [linkId]);

  const fetchCustomers = async (page = 1) => {
    if (!linkInfo?.permissions.canSearch) {
      setError('Search permission not granted');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const searchParams = new URLSearchParams({
        linkId,
        page: page.toString(),
        limit: '10'
      });

      if (query.trim()) {
        searchParams.append('query', query.trim());
        searchParams.append('searchType', searchType);
      }

      const response = await fetch(`/api/public/customers/search?${searchParams}`);
      const data = await response.json();

      if (data.success) {
        setResults(data.data as SearchResults);
        setCurrentPage(page);
      } else {
        setError(data.message);
      }
    } catch {
      setError('An error occurred while searching');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (page = 1) => {
    await fetchCustomers(page);
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setPhotos(files);
  };

  const handleSubmitCustomer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!linkInfo?.permissions.canAdd) {
      setError('Add permission not granted');
      return;
    }

    if (photos.length === 0) {
      setError('At least one photo is required');
      return;
    }

    if (photos.length > 5) {
      setError('Maximum 5 photos allowed');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const submitData = new FormData();
      submitData.append('linkId', linkId);
      submitData.append('fullName', formData.fullName);
      submitData.append('mobileNumber', `${formData.countryCode}${formData.mobileNumber}`);
      submitData.append('idNumber', formData.idNumber);
      submitData.append('notes', formData.notes);
      submitData.append('photoCount', photos.length.toString());

      photos.forEach((photo, index) => {
        submitData.append(`photo${index}`, photo);
      });

      const response = await fetch('/api/public/customers/add', {
        method: 'POST',
        body: submitData,
      });

      const result = await response.json();

      if (result.success) {
        // Reset form
        setFormData({
          fullName: '',
          countryCode: '+49',
          mobileNumber: '',
          idNumber: '',
          notes: ''
        });
        setPhotos([]);

        // Switch to search view and refresh results
        setShowAddForm(false);
        if (linkInfo.permissions.canSearch) {
          await fetchCustomers(1);
        }

        alert('Customer added successfully!');
      } else {
        setError(result.message);
      }
    } catch {
      setError('An error occurred while adding the customer');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Image modal functions
  const openImageModal = (imageUrl: string, imageList: string[], index: number) => {
    setEnlargedImage(imageUrl);
    setEnlargedImageIndex(index);
    setEnlargedImageList(imageList);
  };

  const closeImageModal = () => {
    setEnlargedImage(null);
    setEnlargedImageIndex(0);
    setEnlargedImageList([]);
  };

  const nextImage = () => {
    if (enlargedImageIndex < enlargedImageList.length - 1) {
      const newIndex = enlargedImageIndex + 1;
      setEnlargedImageIndex(newIndex);
      setEnlargedImage(enlargedImageList[newIndex]);
    }
  };

  const prevImage = () => {
    if (enlargedImageIndex > 0) {
      const newIndex = enlargedImageIndex - 1;
      setEnlargedImageIndex(newIndex);
      setEnlargedImage(enlargedImageList[newIndex]);
    }
  };

  // Keyboard navigation for image modal
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (enlargedImage) {
        switch (e.key) {
          case 'Escape':
            closeImageModal();
            break;
          case 'ArrowLeft':
            prevImage();
            break;
          case 'ArrowRight':
            nextImage();
            break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [enlargedImage, enlargedImageIndex, enlargedImageList]);

  if (error && !linkInfo) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
              <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900">Invalid Link</h3>
            <p className="mt-1 text-sm text-gray-500">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!linkInfo) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-white rounded-lg flex items-center justify-center">
                  <svg className="h-5 w-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-white">
                  {linkInfo.name}
                </h1>
                {linkInfo.description && (
                  <p className="text-xs text-indigo-100 hidden sm:block">
                    {linkInfo.description}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-indigo-100">
                Shared by: {linkInfo.createdBy.username}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Action Buttons */}
        <div className="mb-6 flex flex-wrap gap-4">
          {linkInfo.permissions.canSearch && (
            <button
              onClick={() => setShowAddForm(false)}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                !showAddForm
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              🔍 Search Customers
            </button>
          )}
          {linkInfo.permissions.canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                showAddForm
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              ➕ Add Customer
            </button>
          )}
        </div>

        {/* Search Interface */}
        {!showAddForm && linkInfo.permissions.canSearch && (
          <div className="space-y-6">
            {/* Search Form */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Search customers..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch(1)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <select
                    value={searchType}
                    onChange={(e) => setSearchType(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="all">All Fields</option>
                    <option value="name">Name</option>
                    <option value="mobile">Mobile</option>
                    <option value="id">ID Number</option>
                  </select>
                </div>
                <button
                  onClick={() => handleSearch(1)}
                  disabled={loading}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
                >
                  {loading ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Search Results */}
            {results && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">
                    Search Results ({results.pagination.total} found)
                  </h3>
                </div>

                {results.customers.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-lg shadow-md">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 20.5a7.962 7.962 0 01-6-2.709M3 12a9 9 0 1118 0 9 9 0 01-18 0z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No customers found</h3>
                    <p className="mt-1 text-sm text-gray-500">Try adjusting your search criteria.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {results.customers.map((customer) => (
                      <div
                        key={customer._id}
                        className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer"
                        onClick={() => {
                          setSelectedCustomer(customer);
                          setShowModal(true);
                        }}
                      >
                        <div className="p-6">
                          <div className="flex items-center space-x-4">
                            <div className="flex-shrink-0">
                              {customer.photoUrl ? (
                                <img
                                  src={customer.photoUrl}
                                  alt={customer.fullName}
                                  className="h-12 w-12 rounded-full object-cover"
                                />
                              ) : (
                                <div className="h-12 w-12 rounded-full bg-gray-300 flex items-center justify-center">
                                  <svg className="h-6 w-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {customer.fullName}
                              </p>
                              <p className="text-sm text-gray-500 truncate">
                                {customer.mobileNumber}
                              </p>
                            </div>
                            <div>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                {customer.credibility}
                              </span>
                            </div>
                          </div>
                          <div className="mt-4">
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {customer.notes}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {results.pagination.pages > 1 && (
                  <div className="flex items-center justify-between bg-white px-4 py-3 rounded-lg shadow-md">
                    <div className="flex-1 flex justify-between sm:hidden">
                      <button
                        onClick={() => handleSearch(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => handleSearch(currentPage + 1)}
                        disabled={currentPage === results.pagination.pages}
                        className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm text-gray-700">
                          Showing <span className="font-medium">{((currentPage - 1) * results.pagination.limit) + 1}</span> to{' '}
                          <span className="font-medium">
                            {Math.min(currentPage * results.pagination.limit, results.pagination.total)}
                          </span> of{' '}
                          <span className="font-medium">{results.pagination.total}</span> results
                        </p>
                      </div>
                      <div>
                        <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                          <button
                            onClick={() => handleSearch(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                          >
                            <span className="sr-only">Previous</span>
                            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </button>
                          {Array.from({ length: Math.min(5, results.pagination.pages) }, (_, i) => {
                            const page = i + 1;
                            return (
                              <button
                                key={page}
                                onClick={() => handleSearch(page)}
                                className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                  page === currentPage
                                    ? 'z-10 bg-indigo-50 border-indigo-500 text-indigo-600'
                                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                }`}
                              >
                                {page}
                              </button>
                            );
                          })}
                          <button
                            onClick={() => handleSearch(currentPage + 1)}
                            disabled={currentPage === results.pagination.pages}
                            className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                          >
                            <span className="sr-only">Next</span>
                            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                            </svg>
                          </button>
                        </nav>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Add Customer Form */}
        {showAddForm && linkInfo.permissions.canAdd && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-6">Add New Customer</h3>
            <p className="text-sm text-gray-600 mb-6">
              Use this form to add a new customer to the database. All fields are required.
            </p>

            <form onSubmit={handleSubmitCustomer} className="space-y-6">
              {/* Full Name */}
              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  required
                  value={formData.fullName}
                  onChange={handleFormChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter full name"
                />
              </div>

              {/* Mobile Number */}
              <div>
                <label htmlFor="mobileNumber" className="block text-sm font-medium text-gray-700">
                  Mobile Number *
                </label>
                <div className="mt-1 flex">
                  <select
                    name="countryCode"
                    value={formData.countryCode}
                    onChange={handleFormChange}
                    required
                    className="inline-flex items-center px-3 py-2 border border-gray-300 border-r-0 rounded-l-md bg-gray-50 text-gray-500 text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    {countryCodes.map((country) => (
                      <option key={country.code} value={country.code}>
                        {country.flag} {country.code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    id="mobileNumber"
                    name="mobileNumber"
                    required
                    value={formData.mobileNumber}
                    onChange={handleFormChange}
                    className="flex-1 block w-full border border-gray-300 rounded-r-md px-3 py-2 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Enter mobile number"
                  />
                </div>
              </div>

              {/* ID Number */}
              <div>
                <label htmlFor="idNumber" className="block text-sm font-medium text-gray-700">
                  ID Number *
                </label>
                <input
                  type="text"
                  id="idNumber"
                  name="idNumber"
                  required
                  value={formData.idNumber}
                  onChange={handleFormChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter ID number"
                />
              </div>

              {/* Photos */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Photos * (Max 5 photos, 5MB each)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  required
                  onChange={handlePhotoChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                {photos.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm text-gray-600">
                      {photos.length} photo{photos.length !== 1 ? 's' : ''} selected
                    </p>
                    <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2">
                      {photos.map((photo, index) => (
                        <div key={index} className="relative">
                          <img
                            src={URL.createObjectURL(photo)}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-20 object-cover rounded border"
                          />
                          <div className="absolute top-1 left-1 bg-blue-600 text-white text-xs px-1 rounded">
                            {index + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Notes */}
              <div>
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
                  Notes *
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  required
                  rows={4}
                  value={formData.notes}
                  onChange={handleFormChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  placeholder="Enter detailed notes about this customer..."
                />
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {isSubmitting ? 'Adding Customer...' : 'Add Customer'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Customer Detail Modal */}
      {showModal && selectedCustomer && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-40">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Customer Details</h3>
              <button
                onClick={() => {
                  setSelectedCustomer(null);
                  setShowModal(false);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-6">
              {/* Photos */}
              {selectedCustomer.photoUrls && selectedCustomer.photoUrls.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Photos ({selectedCustomer.photoUrls.length})</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {selectedCustomer.photoUrls.map((photoUrl, index) => (
                      <div key={index} className="relative group">
                        <div
                          className="w-full h-32 border-2 border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 transition-colors relative overflow-hidden"
                          style={{
                            backgroundImage: `url(${photoUrl})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat'
                          }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            openImageModal(photoUrl, selectedCustomer.photoUrls || [], index);
                          }}
                        >
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-black bg-opacity-20 rounded-lg pointer-events-none">
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                          </div>
                        </div>
                        <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded font-bold pointer-events-none z-10">
                          {index + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-3 text-center">
                    Click on a photo to enlarge it
                  </p>
                </div>
              )}

              {/* Customer Information */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <h4 className="text-2xl font-bold text-gray-900">{selectedCustomer.fullName}</h4>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                      {selectedCustomer.credibility}
                    </span>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
                    <p className="text-lg font-semibold text-gray-900">{selectedCustomer.mobileNumber}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-1">ID Number</label>
                    <p className="text-lg font-semibold text-gray-900">{selectedCustomer.idNumber}</p>
                  </div>
                </div>

                {/* Notes */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <p className="text-gray-900 leading-relaxed">{selectedCustomer.notes}</p>
                </div>

                {/* Metadata */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Added By</label>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-900">{selectedCustomer.createdBy.username}</span>
                    <span className="text-xs text-gray-500">({selectedCustomer.createdBy.email})</span>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      selectedCustomer.createdBy.role === 'superadmin' ? 'bg-red-100 text-red-800' :
                      selectedCustomer.createdBy.role === 'admin' ? 'bg-blue-100 text-blue-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {selectedCustomer.createdBy.role}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Added on {new Date(selectedCustomer.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Enlargement Modal */}
      {enlargedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
          <button
            onClick={closeImageModal}
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {enlargedImageList.length > 1 && enlargedImageIndex > 0 && (
            <button
              onClick={prevImage}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 z-10"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {enlargedImageList.length > 1 && enlargedImageIndex < enlargedImageList.length - 1 && (
            <button
              onClick={nextImage}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 z-10"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {enlargedImageList.length > 1 && (
            <div className="absolute top-4 left-4 text-white bg-black bg-opacity-50 px-3 py-1 rounded">
              {enlargedImageIndex + 1} / {enlargedImageList.length}
            </div>
          )}

          <div className="max-w-[90vw] max-h-[90vh] flex items-center justify-center">
            <img
              src={enlargedImage}
              alt="Enlarged view"
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div
            className="absolute inset-0 -z-10"
            onClick={closeImageModal}
          />
        </div>
      )}
    </div>
  );
}
