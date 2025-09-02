'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { customerAPI } from '@/lib/client-auth';

export default function AddCustomerPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    fullName: '',
    countryCode: '+49', // Default to Germany
    mobileNumber: '',
    idNumber: '',
    notes: ''
  });
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [captureMode, setCaptureMode] = useState<'upload' | 'camera'>('upload');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Country codes for phone numbers - Popular countries worldwide
  const countryCodes = [
    // European Countries
    { code: '+49', country: 'Deutschland', flag: '🇩🇪' },
    { code: '+43', country: 'Österreich', flag: '🇦🇹' },
    { code: '+41', country: 'Schweiz', flag: '🇨🇭' },
    { code: '+33', country: 'Frankreich', flag: '🇫🇷' },
    { code: '+39', country: 'Italien', flag: '🇮🇹' },
    { code: '+34', country: 'Spanien', flag: '🇪🇸' },
    { code: '+31', country: 'Niederlande', flag: '🇳🇱' },
    { code: '+32', country: 'Belgien', flag: '🇧🇪' },
    { code: '+48', country: 'Polen', flag: '🇵🇱' },
    { code: '+420', country: 'Tschechien', flag: '🇨🇿' },
    { code: '+44', country: 'Großbritannien', flag: '🇬🇧' },
    { code: '+353', country: 'Irland', flag: '🇮🇪' },
    { code: '+46', country: 'Schweden', flag: '🇸🇪' },
    { code: '+47', country: 'Norwegen', flag: '🇳🇴' },
    { code: '+45', country: 'Dänemark', flag: '🇩🇰' },
    { code: '+358', country: 'Finnland', flag: '🇫🇮' },
    { code: '+351', country: 'Portugal', flag: '🇵🇹' },
    { code: '+30', country: 'Griechenland', flag: '🇬🇷' },
    { code: '+90', country: 'Türkei', flag: '🇹🇷' },
    { code: '+7', country: 'Russland', flag: '🇷🇺' },
    { code: '+380', country: 'Ukraine', flag: '🇺🇦' },

    // North America
    { code: '+1', country: 'USA/Kanada', flag: '🇺🇸' },
    { code: '+52', country: 'Mexiko', flag: '🇲🇽' },

    // Asia-Pacific
    { code: '+86', country: 'China', flag: '🇨🇳' },
    { code: '+91', country: 'Indien', flag: '🇮🇳' },
    { code: '+81', country: 'Japan', flag: '🇯🇵' },
    { code: '+82', country: 'Südkorea', flag: '🇰🇷' },
    { code: '+65', country: 'Singapur', flag: '🇸🇬' },
    { code: '+852', country: 'Hongkong', flag: '🇭🇰' },
    { code: '+886', country: 'Taiwan', flag: '🇹🇼' },
    { code: '+66', country: 'Thailand', flag: '🇹🇭' },
    { code: '+84', country: 'Vietnam', flag: '🇻🇳' },
    { code: '+60', country: 'Malaysia', flag: '🇲🇾' },
    { code: '+62', country: 'Indonesien', flag: '🇮🇩' },
    { code: '+63', country: 'Philippinen', flag: '🇵🇭' },
    { code: '+61', country: 'Australien', flag: '🇦🇺' },
    { code: '+64', country: 'Neuseeland', flag: '🇳🇿' },

    // Middle East & Africa
    { code: '+971', country: 'VAE', flag: '🇦🇪' },
    { code: '+966', country: 'Saudi-Arabien', flag: '🇸🇦' },
    { code: '+972', country: 'Israel', flag: '🇮🇱' },
    { code: '+20', country: 'Ägypten', flag: '🇪🇬' },
    { code: '+27', country: 'Südafrika', flag: '🇿🇦' },

    // South America
    { code: '+55', country: 'Brasilien', flag: '🇧🇷' },
    { code: '+54', country: 'Argentinien', flag: '🇦🇷' },
    { code: '+56', country: 'Chile', flag: '🇨🇱' },
    { code: '+57', country: 'Kolumbien', flag: '🇨🇴' },
    { code: '+51', country: 'Peru', flag: '🇵🇪' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    // Validate mobile number
    if (!formData.mobileNumber.trim()) {
      setError('Mobilnummer ist erforderlich');
      setLoading(false);
      return;
    }

    // Validate that country code is selected
    if (!formData.countryCode) {
      setError('Ländercode ist erforderlich');
      setLoading(false);
      return;
    }

    // Validate photos
    if (photos.length === 0) {
      setError('Bitte fügen Sie mindestens ein Foto hinzu');
      setLoading(false);
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('fullName', formData.fullName);
      formDataToSend.append('mobileNumber', `${formData.countryCode}${formData.mobileNumber}`);
      formDataToSend.append('idNumber', formData.idNumber);
      formDataToSend.append('notes', formData.notes);

      // Append all photos
      photos.forEach((photo, index) => {
        formDataToSend.append(`photo${index}`, photo);
      });
      formDataToSend.append('photoCount', photos.length.toString());

      const response = await customerAPI.add(formDataToSend);
      
      if (response.success) {
        // Use the message from the API response which varies based on user role
        setSuccess(response.message + ' Weiterleitung zum Dashboard...');

        // Reset form
        setFormData({
          fullName: '',
          countryCode: '+49',
          mobileNumber: '',
          idNumber: '',
          notes: ''
        });
        setPhotos([]);
        setPhotoPreviews([]);
        setPhoto(null);
        setPhotoPreview(null);
        stopCamera();
        // Reset file input
        const fileInput = document.getElementById('photos') as HTMLInputElement;
        if (fileInput) fileInput.value = '';

        // Clean up photo preview URLs to prevent memory leaks
        photoPreviews.forEach(url => URL.revokeObjectURL(url));

        // Redirect to dashboard after showing success message
        setTimeout(() => {
          router.push('/dashboard');
        }, 1500);
      } else {
        setError(response.message);
      }
    } catch {
      setError('Ein Fehler ist beim Hinzufügen des Kunden aufgetreten');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newPhotos: File[] = [];
      const newPreviews: string[] = [];

      // Process each selected file
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Validate file type
        if (!file.type.startsWith('image/')) {
          setError(`File ${file.name} is not a valid image file`);
          return;
        }

        // Validate file size (5MB max)
        if (file.size > 5 * 1024 * 1024) {
          setError(`File ${file.name} is too large. Maximum size is 5MB`);
          return;
        }

        newPhotos.push(file);
        newPreviews.push(URL.createObjectURL(file));
      }

      // Add new photos to existing ones
      setPhotos(prevPhotos => [...prevPhotos, ...newPhotos]);
      setPhotoPreviews(prevPreviews => [...prevPreviews, ...newPreviews]);
      setError('');
    }
  };

  // Camera functions
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsCameraActive(true);
        setError('');
      }
    } catch (err) {
      setError('Unable to access camera. Please check permissions.');
      console.error('Camera error:', err);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  }, []);

  const capturePhoto = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0);

        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], `camera-capture-${Date.now()}.jpg`, {
              type: 'image/jpeg'
            });
            const preview = URL.createObjectURL(file);

            // Add to photos array
            setPhotos(prevPhotos => [...prevPhotos, file]);
            setPhotoPreviews(prevPreviews => [...prevPreviews, preview]);
            stopCamera();
            setError('');
          }
        }, 'image/jpeg', 0.8);
      }
    }
  }, [stopCamera]);

  const switchCaptureMode = (mode: 'upload' | 'camera') => {
    setCaptureMode(mode);
    if (mode === 'upload') {
      stopCamera();
    }
    setPhoto(null);
    setPhotoPreview(null);
    setError('');
  };

  // Function to remove a specific photo
  const removePhoto = (index: number) => {
    // Revoke the object URL to prevent memory leaks
    URL.revokeObjectURL(photoPreviews[index]);

    // Remove photo and preview at the specified index
    setPhotos(prevPhotos => prevPhotos.filter((_, i) => i !== index));
    setPhotoPreviews(prevPreviews => prevPreviews.filter((_, i) => i !== index));
  };

  // Cleanup camera on component unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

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
      <div className="max-w-3xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Schlechten Kunden hinzufügen</h2>
            <p className="text-gray-600">
              Einen neuen Kundendatensatz zur Datenbank hinzufügen
            </p>
          </div>

          <div className="bg-white shadow rounded-lg">
            <form onSubmit={handleSubmit} className="space-y-6 p-6">
              {/* Full Name */}
              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                  Vollständiger Name *
                </label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  value={formData.fullName}
                  onChange={handleChange}
                />
              </div>

              {/* Mobile Number */}
              <div>
                <label htmlFor="mobileNumber" className="block text-sm font-medium text-gray-700">
                  Handynummer *
                </label>
                <div className="mt-1 flex">
                  {/* Country Code Selector */}
                  <select
                    name="countryCode"
                    value={formData.countryCode}
                    onChange={handleChange}
                    required
                    className="inline-flex items-center px-3 py-2 border border-gray-300 border-r-0 rounded-l-md bg-gray-50 text-gray-500 text-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    {countryCodes.map((country) => (
                      <option key={country.code} value={country.code}>
                        {country.flag} {country.code}
                      </option>
                    ))}
                  </select>
                  {/* Mobile Number Input */}
                  <input
                    type="tel"
                    id="mobileNumber"
                    name="mobileNumber"
                    required
                    placeholder="123456789"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-r-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    value={formData.mobileNumber}
                    onChange={handleChange}
                  />
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  Wählen Sie den Ländercode und geben Sie die Mobilnummer ein
                </p>
              </div>

              {/* ID Number */}
              <div>
                <label htmlFor="idNumber" className="block text-sm font-medium text-gray-700">
                  Ausweisnummer *
                </label>
                <input
                  type="text"
                  id="idNumber"
                  name="idNumber"
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  value={formData.idNumber}
                  onChange={handleChange}
                />
              </div>

              {/* Photo */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Foto *
                </label>

                {/* Capture Mode Toggle */}
                <div className="flex space-x-4 mb-4">
                  <button
                    type="button"
                    onClick={() => switchCaptureMode('upload')}
                    className={`px-4 py-2 rounded-md text-sm font-medium ${
                      captureMode === 'upload'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    📁 Datei hochladen
                  </button>
                  <button
                    type="button"
                    onClick={() => switchCaptureMode('camera')}
                    className={`px-4 py-2 rounded-md text-sm font-medium ${
                      captureMode === 'camera'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    📷 Foto aufnehmen
                  </button>
                </div>

                {/* File Upload Mode */}
                {captureMode === 'upload' && (
                  <div>
                    <input
                      type="file"
                      id="photos"
                      name="photos"
                      accept="image/*"
                      multiple
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                      onChange={handlePhotoChange}
                    />
                    <p className="mt-1 text-sm text-gray-500">
                      Upload clear photos of the customer (max 5MB each, multiple files allowed)
                    </p>
                  </div>
                )}

                {/* Camera Mode */}
                {captureMode === 'camera' && (
                  <div className="space-y-4">
                    {!isCameraActive ? (
                      <button
                        type="button"
                        onClick={startCamera}
                        className="w-full px-4 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        📷 Start Camera
                      </button>
                    ) : (
                      <div className="space-y-3">
                        <div className="relative bg-black rounded-lg overflow-hidden">
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            className="w-full h-64 object-cover"
                          />
                        </div>
                        <div className="flex space-x-3">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            📸 Capture Photo
                          </button>
                          <button
                            type="button"
                            onClick={stopCamera}
                            className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                          >
                            ❌ Stop Camera
                          </button>
                        </div>
                      </div>
                    )}
                    <canvas ref={canvasRef} className="hidden" />
                  </div>
                )}

                {/* Photo Previews */}
                {photoPreviews.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Fotos ({photoPreviews.length}):
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {photoPreviews.map((preview, index) => (
                        <div key={index} className="relative">
                          <img
                            src={preview}
                            alt={`Photo preview ${index + 1}`}
                            className="w-24 h-24 object-cover rounded-lg border-2 border-gray-300"
                          />
                          <button
                            type="button"
                            onClick={() => removePhoto(index)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Single Photo Preview (for camera capture) */}
                {photoPreview && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-gray-700 mb-2">Kamera Vorschau:</p>
                    <div className="relative inline-block">
                      <img
                        src={photoPreview}
                        alt="Camera photo preview"
                        className="w-32 h-32 object-cover rounded-lg border-2 border-gray-300"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPhoto(null);
                          setPhotoPreview(null);
                          if (photoPreview) {
                            URL.revokeObjectURL(photoPreview);
                          }
                        }}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Notes */}
              <div>
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
                  Notizen *
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={4}
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="Describe why this customer is marked as bad..."
                  value={formData.notes}
                  onChange={handleChange}
                />
              </div>

              {/* Error Message */}
              {error && (
                <div className="rounded-md bg-red-50 p-4">
                  <div className="text-sm text-red-700">{error}</div>
                </div>
              )}

              {/* Success Message */}
              {success && (
                <div className="rounded-md bg-green-50 p-4">
                  <div className="text-sm text-green-700">{success}</div>
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end space-x-3">
                <Link
                  href="/dashboard"
                  className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-indigo-600 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Wird hinzugefügt...' : 'Kunde hinzufügen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
