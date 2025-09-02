'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { authAPI, userAPI } from '@/lib/client-auth';
import { User } from '@/types';

interface UsersData {
  users: User[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    limit: number;
  };
}

export default function AdminUsersPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [usersData, setUsersData] = useState<UsersData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [newUser, setNewUser] = useState({
    email: '',
    companyName: '',
    role: 'company'
  });

  useEffect(() => {
    fetchCurrentUser();
    fetchUsers();
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const response = await authAPI.getMe();
      if (response.success && response.user) {
        setCurrentUser(response.user);
      }
    } catch {
      console.error('Error fetching current user');
    }
  };

  const fetchUsers = async (page = 1) => {
    setLoading(true);
    setError('');

    try {
      const response = await userAPI.getAll({ page, limit: 10 });
      
      if (response.success) {
        setUsersData(response.data as UsersData);
        setCurrentPage(page);
      } else {
        setError(response.message);
      }
    } catch {
      setError('An error occurred while fetching users');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError('');
    setCreateSuccess('');

    try {
      const response = await authAPI.register(newUser);
      
      if (response.success) {
        setCreateSuccess(response.message || 'Benutzer erfolgreich erstellt!');
        setNewUser({
          email: '',
          companyName: '',
          role: 'company'
        });
        setShowCreateForm(false);
        fetchUsers(currentPage); // Refresh the list
      } else {
        setCreateError(response.message);
      }
    } catch (error) {
      console.error('User creation error:', error);
      setCreateError('Ein Fehler ist beim Erstellen des Benutzers aufgetreten');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string, username: string) => {
    if (!confirm(`Sind Sie sicher, dass Sie den Benutzer "${username}" löschen möchten?`)) {
      return;
    }

    try {
      const response = await userAPI.delete(userId);
      
      if (response.success) {
        fetchUsers(currentPage); // Refresh the list
      } else {
        setError(response.message);
      }
    } catch {
      setError('An error occurred while deleting the user');
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'superadmin':
        return 'bg-red-100 text-red-800';
      case 'admin':
        return 'bg-blue-100 text-blue-800';
      case 'company':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };



  const canDeleteUser = (user: User) => {
    if (!currentUser) return false;
    if (user._id === currentUser._id) return false; // Can't delete self
    return currentUser.role === 'superadmin';
  };

  if (loading && !usersData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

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
                    <span className="hidden sm:inline">Mieter-Blacklist</span>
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
              <Link
                href="/search"
                className="text-white hover:bg-black hover:bg-opacity-20 px-2 py-2 sm:px-5 sm:py-2.5 rounded-lg text-sm sm:text-base font-semibold transition-all duration-200 flex items-center space-x-1 sm:space-x-2 border border-transparent hover:border-white hover:border-opacity-30"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span className="hidden sm:inline">Suchen</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-8 flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Benutzer verwalten</h2>
              <p className="text-gray-600">
                Benutzerkonten erstellen und verwalten
              </p>
            </div>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              {showCreateForm ? 'Abbrechen' : 'Benutzer erstellen'}
            </button>
          </div>

          {/* Create User Form */}
          {showCreateForm && (
            <div className="bg-white shadow rounded-lg mb-6">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Neuen Benutzer erstellen</h3>
              </div>
              <form onSubmit={handleCreateUser} className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="companyName" className="block text-sm font-medium text-gray-700">
                      Firmenname *
                    </label>
                    <input
                      type="text"
                      id="companyName"
                      required
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      value={newUser.companyName}
                      onChange={(e) => setNewUser({ ...newUser, companyName: e.target.value })}
                      placeholder="Firmenname eingeben"
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                      E-Mail *
                    </label>
                    <input
                      type="email"
                      id="email"
                      required
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                      placeholder="benutzer@firma.de"
                    />
                  </div>
                  <div>
                    <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                      Rolle *
                    </label>
                    <select
                      id="role"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      value={newUser.role}
                      onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                    >
                      {currentUser?.role === 'superadmin' && (
                        <option value="admin">Administrator</option>
                      )}
                      <option value="company">Unternehmen</option>
                    </select>
                  </div>
                </div>

                {createError && (
                  <div className="rounded-md bg-red-50 p-4">
                    <div className="text-sm text-red-700">{createError}</div>
                  </div>
                )}

                {createSuccess && (
                  <div className="rounded-md bg-green-50 p-4">
                    <div className="text-sm text-green-700">{createSuccess}</div>
                  </div>
                )}

                {/* Information about email process */}
                <div className="rounded-md bg-blue-50 p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-blue-800">
                        Passwort-Setup per E-Mail
                      </h3>
                      <div className="mt-2 text-sm text-blue-700">
                        <p>
                          Der neue Benutzer erhält eine E-Mail mit einem Link zum Festlegen des Passworts.
                          Die Anmeldung erfolgt dann nur mit E-Mail-Adresse und Passwort.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    disabled={createLoading}
                    className="bg-indigo-600 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {createLoading ? 'Wird erstellt...' : 'Benutzer erstellen'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="rounded-md bg-red-50 p-4 mb-6">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {/* Users List */}
          {usersData && (
            <div className="bg-white shadow rounded-lg">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">
                  Benutzer ({usersData.pagination.totalCount})
                </h3>
              </div>
              
              {usersData.users.length === 0 ? (
                <div className="px-6 py-8 text-center">
                  <p className="text-gray-500">Keine Benutzer gefunden.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {usersData.users.map((user) => (
                    <div key={user._id} className="px-6 py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <h4 className="text-lg font-medium text-gray-900">
                              {user.username}
                            </h4>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleBadgeColor(user.role)}`}>
                              {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                            </span>
                          </div>
                          <div className="mt-1 text-sm text-gray-600">
                            {user.email}
                          </div>
                          <div className="mt-1 text-xs text-gray-500">
                            Erstellt am {new Date(user.createdAt).toLocaleDateString('de-DE')}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {canDeleteUser(user) && (
                            <button
                              onClick={() => handleDeleteUser(user._id, user.username || user.email)}
                              className="text-red-600 hover:text-red-800 text-sm font-medium"
                            >
                              Löschen
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pagination */}
              {usersData.pagination.totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-700">
                      Showing page {usersData.pagination.currentPage} of {usersData.pagination.totalPages}
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => fetchUsers(currentPage - 1)}
                        disabled={!usersData.pagination.hasPrevPage}
                        className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => fetchUsers(currentPage + 1)}
                        disabled={!usersData.pagination.hasNextPage}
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
    </div>
  );
}
