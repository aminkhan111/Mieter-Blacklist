'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { customerAPI } from '@/lib/client-auth';
import { Customer } from '@/types';

interface SearchResults {
  customers: (Customer & { createdBy: { username: string; email: string; role: string } })[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    limit: number;
  };
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState('all');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState<(Customer & { createdBy: { username: string; email: string; role: string } }) | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Image enlargement modal states
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const [enlargedImageIndex, setEnlargedImageIndex] = useState<number>(0);
  const [enlargedImageList, setEnlargedImageList] = useState<string[]>([]);

  // Delete functionality states
  const [isDeleting, setIsDeleting] = useState(false);

  // Function to open image enlargement modal
  const openImageModal = (imageUrl: string, imageList: string[], index: number) => {
    setEnlargedImage(imageUrl);
    setEnlargedImageIndex(index);
    setEnlargedImageList(imageList);
  };

  // Function to close image enlargement modal
  const closeImageModal = () => {
    setEnlargedImage(null);
    setEnlargedImageIndex(0);
    setEnlargedImageList([]);
  };

  // Function to navigate to next image
  const nextImage = () => {
    if (enlargedImageIndex < enlargedImageList.length - 1) {
      const newIndex = enlargedImageIndex + 1;
      setEnlargedImageIndex(newIndex);
      setEnlargedImage(enlargedImageList[newIndex]);
    }
  };

  // Function to navigate to previous image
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

  // Delete customer function
  const handleDeleteCustomer = async (customerId: string, customerName: string) => {
    const confirmMessage = `Sind Sie sicher, dass Sie den Kunden "${customerName}" löschen möchten?\n\nDiese Aktion kann nicht rückgängig gemacht werden.`;

    if (!confirm(confirmMessage)) {
      return;
    }

    setIsDeleting(true);

    try {
      const response = await customerAPI.delete(customerId);

      if (response.success) {
        // Close the modal
        setSelectedCustomer(null);
        setShowModal(false);

        // Refresh the search results
        if (query.trim()) {
          await handleSearch(currentPage);
        } else {
          await fetchCustomers(currentPage);
        }

        alert(`Kunde "${customerName}" wurde erfolgreich gelöscht.`);
      } else {
        alert(`Fehler beim Löschen: ${response.message}`);
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Ein Fehler ist beim Löschen aufgetreten.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSearch = async (page = 1) => {
    if (!query.trim()) {
      // If no query, fetch all customers
      await fetchCustomers(page);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await customerAPI.search({
        query: query.trim(),
        searchType,
        page,
        limit: 10
      });

      if (response.success) {
        setResults(response.data as SearchResults);
        setCurrentPage(page);
      } else {
        setError(response.message);
      }
    } catch {
      setError('An error occurred while searching');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async (page = 1) => {
    setLoading(true);
    setError('');

    try {
      const response = await customerAPI.search({
        page,
        limit: 10
      });

      if (response.success) {
        console.log('Fetch customers response:', response.data); // Debug log
        console.log('First customer photoUrls:', (response.data as SearchResults).customers[0]?.photoUrls); // Debug log
        setResults(response.data as SearchResults);
        setCurrentPage(page);
      } else {
        setError(response.message);
      }
    } catch {
      setError('An error occurred while fetching customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(1);
  };

  const handlePageChange = (page: number) => {
    if (query.trim()) {
      handleSearch(page);
    } else {
      fetchCustomers(page);
    }
  };

  const openCustomerModal = (customer: Customer & { createdBy: { username: string; email: string; role: string } }) => {
    console.log('Customer data:', customer); // Debug log
    console.log('PhotoUrls:', customer.photoUrls); // Debug log
    setSelectedCustomer(customer);
    setShowModal(true);
  };

  const closeCustomerModal = () => {
    setSelectedCustomer(null);
    setShowModal(false);
  };

  // Handle keyboard events for modal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showModal) {
        closeCustomerModal();
      }
    };

    if (showModal) {
      document.addEventListener('keydown', handleKeyDown);
      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [showModal]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/dashboard" className="flex items-center space-x-3 hover:opacity-80 transition-opacity">
                {/* Logo/Icon */}
                <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-lg sm:text-xl font-bold text-white">
                    <span className="hidden sm:inline">Schlechte Kunden Datenbank</span>
                    <span className="sm:hidden">Kunden DB</span>
                  </h1>
                  <p className="text-xs text-indigo-100 hidden sm:block">
                    Kundenverwaltungssystem
                  </p>
                </div>
              </Link>
            </div>
            <div className="flex items-center space-x-1 sm:space-x-3">
              <Link
                href="/dashboard"
                className="text-white hover:bg-black hover:bg-opacity-20 px-2 py-2 sm:px-5 sm:py-2.5 rounded-lg text-sm sm:text-base font-semibold transition-all duration-200 flex items-center space-x-1 sm:space-x-2 border border-transparent hover:border-white hover:border-opacity-30"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5a2 2 0 012-2h4a2 2 0 012 2v2H8V5z" />
                </svg>
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <Link
                href="/add-customer"
                className="text-white hover:bg-black hover:bg-opacity-20 px-2 py-2 sm:px-5 sm:py-2.5 rounded-lg text-sm sm:text-base font-semibold transition-all duration-200 flex items-center space-x-1 sm:space-x-2 border border-transparent hover:border-white hover:border-opacity-30"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span className="hidden sm:inline">Kunde hinzufügen</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Kunden suchen</h2>
            <p className="text-gray-600">
              Die schlechte Kundendatenbank durchsuchen
            </p>
          </div>

          {/* Search Form */}
          <div className="bg-white shadow rounded-lg mb-6">
            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label htmlFor="query" className="block text-sm font-medium text-gray-700 mb-2">
                    Suchanfrage
                  </label>
                  <input
                    type="text"
                    id="query"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="Name, Handynummer oder Ausweisnummer eingeben..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="searchType" className="block text-sm font-medium text-gray-700 mb-2">
                    Suchtyp
                  </label>
                  <select
                    id="searchType"
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    value={searchType}
                    onChange={(e) => setSearchType(e.target.value)}
                  >
                    <option value="all">Alle Felder</option>
                    <option value="name">Nur Name</option>
                    <option value="mobile">Nur Handy</option>
                    <option value="id">Nur Ausweis</option>
                  </select>
                </div>
              </div>
              <div className="mt-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    fetchCustomers(1);
                  }}
                  className="bg-gray-300 hover:bg-gray-400 text-gray-700 px-4 py-2 rounded-md text-sm font-medium"
                >
                  Löschen
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Suche läuft...' : 'Suchen'}
                </button>
              </div>
            </form>
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-md bg-red-50 p-4 mb-6">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {/* Results */}
          {results && (
            <div className="bg-white shadow rounded-lg">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">
                  Suchergebnisse ({results.pagination.totalCount} gefunden)
                </h3>
              </div>
              
              {results.customers.length === 0 ? (
                <div className="px-6 py-8 text-center">
                  <p className="text-gray-500">Keine Kunden gefunden, die Ihren Suchkriterien entsprechen.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {results.customers.map((customer) => (
                    <div
                      key={customer._id}
                      className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors duration-200"
                      onClick={() => openCustomerModal(customer)}
                    >
                      <div className="flex items-start space-x-4">
                        {/* Photo Preview - Show multiple photos if available */}
                        <div className="flex-shrink-0">
                          {customer.photoUrls && customer.photoUrls.length > 1 ? (
                            <div className="relative">
                              <div className="grid grid-cols-2 gap-1 w-16 h-16">
                                {customer.photoUrls.slice(0, 4).map((photoUrl, index) => (
                                  <Image
                                    key={index}
                                    src={photoUrl}
                                    alt={`${customer.fullName} - ${index + 1}`}
                                    width={30}
                                    height={30}
                                    className={`object-cover rounded ${
                                      customer.photoUrls!.length === 2 ? 'w-7 h-16' :
                                      customer.photoUrls!.length === 3 && index === 0 ? 'w-16 h-7' : 'w-7 h-7'
                                    }`}
                                  />
                                ))}
                              </div>
                              {customer.photoUrls.length > 4 && (
                                <div className="absolute -bottom-1 -right-1 bg-gray-800 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                  +{customer.photoUrls.length - 4}
                                </div>
                              )}
                            </div>
                          ) : (
                            <Image
                              src={customer.photoUrl}
                              alt={customer.fullName}
                              width={64}
                              height={64}
                              className="w-16 h-16 rounded-lg object-cover"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="text-lg font-medium text-gray-900 truncate">
                              {customer.fullName}
                            </h4>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              {customer.credibility}
                            </span>
                          </div>
                          <div className="mt-1 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
                            <div>
                              <span className="font-medium">Mobile:</span> {customer.mobileNumber}
                            </div>
                            <div>
                              <span className="font-medium">ID:</span> {customer.idNumber}
                            </div>
                          </div>
                          <div className="mt-2">
                            <p className="text-sm text-gray-700 line-clamp-2">
                              <span className="font-medium">Notes:</span> {customer.notes}
                            </p>
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="text-xs text-gray-500">
                              Hinzugefügt von {customer.createdBy.username} am {new Date(customer.createdAt).toLocaleDateString()}
                            </div>
                            <div className="text-xs text-blue-600 font-medium">
                              Klicken für Details →
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {results.pagination.totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-700">
                      Showing page {results.pagination.currentPage} of {results.pagination.totalPages}
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={!results.pagination.hasPrevPage}
                        className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={!results.pagination.hasNextPage}
                        className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Customer Detail Modal */}
      {showModal && selectedCustomer && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-gray-900">Kundendetails</h3>
              <button
                onClick={closeCustomerModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="mt-4">
              <div className="flex flex-col gap-6">
                {/* Customer Photos */}
                <div className="w-full">
                  {selectedCustomer.photoUrls && selectedCustomer.photoUrls.length > 0 ? (
                    <div>
                      <h5 className="text-sm font-medium text-gray-700 mb-3">
                        Fotos ({selectedCustomer.photoUrls.length})
                      </h5>



                      {/* Photo Gallery Grid - Simplified */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {selectedCustomer.photoUrls.map((photoUrl, index) => {
                          console.log(`Rendering photo ${index + 1}:`, photoUrl);
                          return (
                            <div key={index} className="relative">
                              {/* Clickable container with image background */}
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
                                  console.log('Opening image modal:', photoUrl);
                                  openImageModal(photoUrl, selectedCustomer.photoUrls || [], index);
                                }}
                              >
                                {/* Fallback img tag (hidden but helps with loading) */}
                                <img
                                  src={photoUrl}
                                  alt={`Photo ${index + 1}`}
                                  style={{ display: 'none' }}
                                  onLoad={() => console.log(`✅ Image ${index + 1} loaded`)}
                                  onError={() => console.error(`❌ Image ${index + 1} failed`)}
                                />

                                {/* Hover overlay with zoom icon - positioned inside the clickable div */}
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-black bg-opacity-20 rounded-lg pointer-events-none">
                                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                  </svg>
                                </div>
                              </div>

                              {/* Photo number - positioned outside clickable area */}
                              <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded font-bold pointer-events-none z-10">
                                {index + 1}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Click instruction */}
                      <p className="text-xs text-gray-500 mt-3 text-center">
                        Klicken Sie auf ein Foto, um es in voller Größe zu öffnen
                      </p>
                    </div>
                  ) : (
                    <div>
                      <h5 className="text-sm font-medium text-gray-700 mb-3">Foto</h5>
                      <div className="flex justify-center">
                        <div className="relative group cursor-pointer">
                          <img
                            src={selectedCustomer.photoUrl}
                            alt={selectedCustomer.fullName}
                            className="w-48 h-48 object-cover rounded-lg border-2 border-gray-200 hover:border-indigo-300 transition-colors"
                            onClick={() => window.open(selectedCustomer.photoUrl, '_blank')}
                            onLoad={() => console.log('✅ Single photo loaded successfully')}
                            onError={() => console.log('❌ Single photo failed to load')}
                          />
                          {/* Hover overlay */}
                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 rounded-lg transition-all duration-200 flex items-center justify-center">
                            <svg className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-3 text-center">
                        Klicken Sie auf das Foto, um es in voller Größe zu öffnen
                      </p>
                    </div>
                  )}
                </div>

                {/* Customer Information */}
                <div className="w-full space-y-4">
                  {/* Name, Status and Delete Button */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <h4 className="text-2xl font-bold text-gray-900">{selectedCustomer.fullName}</h4>
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                        {selectedCustomer.credibility}
                      </span>
                    </div>

                    {/* Delete Button */}
                    <button
                      onClick={() => handleDeleteCustomer(selectedCustomer._id, selectedCustomer.fullName)}
                      disabled={isDeleting}
                      className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white transition-colors ${
                        isDeleting
                          ? 'bg-gray-400 cursor-not-allowed'
                          : 'bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500'
                      }`}
                      title="Kunde löschen"
                    >
                      {isDeleting ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Löschen...
                        </>
                      ) : (
                        <>
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Löschen
                        </>
                      )}
                    </button>
                  </div>

                  {/* Contact Information */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Handynummer</label>
                      <p className="text-lg font-semibold text-gray-900">{selectedCustomer.mobileNumber}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Ausweisnummer</label>
                      <p className="text-lg font-semibold text-gray-900">{selectedCustomer.idNumber}</p>
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Notizen</label>
                    <p className="text-gray-900 leading-relaxed">{selectedCustomer.notes}</p>
                  </div>

                  {/* Metadata */}
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <label className="block text-sm font-medium text-blue-700 mb-2">Datensatz-Informationen</label>
                    <div className="space-y-1 text-sm text-blue-900">
                      <p><span className="font-medium">Hinzugefügt von:</span> {selectedCustomer.createdBy.username} ({selectedCustomer.createdBy.role})</p>
                      <p><span className="font-medium">E-Mail:</span> {selectedCustomer.createdBy.email}</p>
                      <p><span className="font-medium">Hinzugefügt am:</span> {new Date(selectedCustomer.createdAt).toLocaleDateString('de-DE', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end pt-4 border-t border-gray-200 mt-6">
              <button
                onClick={closeCustomerModal}
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Enlargement Modal */}
      {enlargedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50">
          {/* Close button */}
          <button
            onClick={closeImageModal}
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
          >
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Previous button */}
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

          {/* Next button */}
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

          {/* Image counter */}
          {enlargedImageList.length > 1 && (
            <div className="absolute top-4 left-4 text-white bg-black bg-opacity-50 px-3 py-1 rounded">
              {enlargedImageIndex + 1} / {enlargedImageList.length}
            </div>
          )}

          {/* Main image */}
          <div className="max-w-[90vw] max-h-[90vh] flex items-center justify-center">
            <img
              src={enlargedImage}
              alt="Enlarged view"
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          {/* Click outside to close */}
          <div
            className="absolute inset-0 -z-10"
            onClick={closeImageModal}
          />
        </div>
      )}
    </div>
  );
}
