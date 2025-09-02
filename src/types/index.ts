export interface User {
  _id: string;
  username?: string; // Make username optional
  email: string;
  role: 'superadmin' | 'admin' | 'company';
  companyName?: string; // Add company name
  isActive?: boolean; // Add active status
  createdAt: Date;
}

export interface Customer {
  _id: string;
  fullName: string;
  mobileNumber: string;
  idNumber: string;
  photoUrl: string;
  photoUrls?: string[]; // Array of photo URLs for multiple photos
  credibility: 'Bad';
  notes: string;
  createdBy: string;
  createdAt: Date;
  // Approval system fields
  approvalStatus: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: Date;
  rejectionReason?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: User;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export interface JWTPayload {
  userId: string;
  username: string;
  email: string;
  role: 'superadmin' | 'admin' | 'company';
  iat?: number;
  exp?: number;
}

export interface CustomerFormData {
  fullName: string;
  mobileNumber: string;
  idNumber: string;
  notes: string;
  photo: File;
}

export interface SearchFilters {
  query?: string;
  searchType?: 'all' | 'name' | 'mobile' | 'id';
  page?: number;
  limit?: number;
}
