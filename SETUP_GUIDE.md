# Bad Customer Database - Quick Setup Guide

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 18+ installed
- MongoDB Atlas account
- Cloudinary account

### 2. Environment Setup

Create `.env.local` file in the root directory:

```env
# MongoDB Configuration
MONGODB_URI=mongodb+srv://your-username:your-password@your-cluster.mongodb.net/bad-customer-db?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# Next.js Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret-key
```

### 3. Installation & Testing

```bash
# Install dependencies
npm install

# Test system configuration
npm run test

# Create super admin user
npm run seed

# Start development server
npm run dev
```

### 4. Access the Application

- Open http://localhost:3000
- Login with:
  - **Username**: `superadmin`
  - **Password**: `SuperAdmin123!`

⚠️ **IMPORTANT**: Change the default password after first login!

## 🔧 System Features

### Authentication & Roles
- **Super Admin**: Create/delete admins, view all data
- **Admin**: Create branch users, add/search customers
- **Branch**: Add/search customers only

### Customer Management
- Add bad customer records with photo upload
- Search by name, mobile number, or ID
- Automatic Cloudinary image storage
- Comprehensive notes and tracking

### Security Features
- JWT token authentication
- bcrypt password hashing
- Role-based access control
- Protected API routes
- Input validation

## 📱 Pages Overview

- `/login` - User authentication
- `/dashboard` - Main control panel
- `/add-customer` - Add new bad customer
- `/search` - Search customer database
- `/admin/users` - User management (admin only)

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Create user (protected)
- `GET /api/auth/me` - Get user info (protected)

### Customer Management
- `POST /api/customers/add` - Add customer (protected)
- `GET /api/customers/search` - Search customers (protected)

### User Management
- `GET /api/users` - List users (admin only)
- `DELETE /api/users` - Delete user (super admin only)

## 🛠️ Troubleshooting

### Common Issues

1. **Build Errors**
   ```bash
   npm run build
   ```
   Check for TypeScript errors and fix them.

2. **Database Connection Issues**
   - Verify MongoDB URI in `.env.local`
   - Check network access in MongoDB Atlas
   - Ensure database user has proper permissions

3. **Cloudinary Upload Issues**
   - Verify Cloudinary credentials
   - Check API key permissions
   - Ensure folder permissions are set

4. **Authentication Issues**
   - Verify JWT_SECRET is set
   - Check token expiration settings
   - Clear browser localStorage if needed

### Testing Commands

```bash
# Test system configuration
npm run test

# Check build
npm run build

# Lint code
npm run lint
```

## 🔒 Security Checklist

- [ ] Change default super admin password
- [ ] Use strong JWT secrets in production
- [ ] Enable HTTPS in production
- [ ] Set up proper CORS policies
- [ ] Monitor user activities
- [ ] Regular security updates

## 📈 Production Deployment

1. **Environment Variables**
   - Set all required environment variables
   - Use production MongoDB cluster
   - Configure production Cloudinary settings

2. **Build & Deploy**
   ```bash
   npm run build
   npm start
   ```

3. **Security**
   - Enable HTTPS
   - Set up monitoring
   - Configure logging
   - Set up backups

## 🆘 Support

If you encounter issues:

1. Check the console for error messages
2. Verify all environment variables are set
3. Run the test script: `npm run test`
4. Check the README.md for detailed documentation

## 📝 Development Notes

- Built with Next.js 15 (App Router)
- Uses MongoDB with Mongoose ODM
- Cloudinary for image storage
- TailwindCSS for styling
- TypeScript for type safety

---

**Happy coding! 🎉**
