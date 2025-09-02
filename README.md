# 🇩🇪 Mieter-Blacklist System

Eine umfassende Next.js 15 Anwendung zur Verwaltung von schlechten Kundendatensätzen mit rollenbasierter Authentifizierung und Cloudinary Bildspeicherung.

**Vollständig in deutscher Sprache für deutsche Geschäftskunden entwickelt.**

## ✨ Funktionen

### 🔐 Authentifizierung & Benutzerrollen
- **JWT-Authentifizierung** mit bcrypt Passwort-Hashing
- **E-Mail-basierte Benutzerregistrierung** mit automatischen Passwort-Setup-Links
- **Rollenbasierte Zugriffskontrolle**:
  - **Super Administrator**: Kann Administrator-Konten erstellen/löschen, alle Daten einsehen
  - **Administrator**: Kann Unternehmensbenutzer erstellen, Kunden hinzufügen/suchen
  - **Unternehmen**: Kann Kunden hinzufügen/suchen, keine Benutzerverwaltung
- **Anmeldung nur mit E-Mail und Passwort** (kein Benutzername erforderlich)

### 👥 Kundenverwaltung
- Schlechte Kundendatensätze mit Foto-Upload hinzufügen
- Kunden nach Name, Handynummer oder Ausweisnummer suchen
- Automatischer Foto-Upload zu Cloudinary
- Umfassende Kundeninformationsspeicherung
- Klickbare Suchergebnisse mit detaillierter Modalansicht

### 🛡️ Sicherheitsfeatures
- JWT-Token-basierte Authentifizierung
- Passwort-Hashing mit bcrypt
- Rollenbasierter Routenschutz
- Sichere API-Endpunkte
- Eingabevalidierung und -bereinigung

## 🚀 Technologie-Stack

- **Frontend**: Next.js 15 (App Router), React, TailwindCSS
- **Backend**: Next.js API Routes
- **Datenbank**: MongoDB Atlas mit Mongoose
- **Authentifizierung**: JWT + bcrypt
- **Datei-Upload**: Multer + Cloudinary
- **Sprache**: TypeScript
- **UI-Sprache**: Vollständig auf Deutsch

## 📋 Installationsanleitung

### 1. Repository klonen

```bash
git clone https://github.com/srabansamal30-oss/schlechter-kunden-db.git
cd schlechter-kunden-db
```

### 2. Abhängigkeiten installieren

```bash
npm install
```

### 3. Umgebungskonfiguration

Erstellen Sie eine `.env.local` Datei im Hauptverzeichnis:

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

# Email Configuration (for user account setup)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com

# Next.js Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret-key
```

### 2. MongoDB Atlas Setup

1. Create a MongoDB Atlas account at https://www.mongodb.com/atlas
2. Create a new cluster
3. Create a database user
4. Get your connection string and update `MONGODB_URI` in `.env.local`

### 3. Cloudinary Setup

1. Create a Cloudinary account at https://cloudinary.com
2. Get your Cloud Name, API Key, and API Secret from the dashboard
3. Update the Cloudinary variables in `.env.local`

### 4. Installation

```bash
# Install dependencies
npm install

# Test the system configuration
npm run test

# Seed the super admin user
npm run seed

# Start the development server
npm run dev
```

### 5. Default Super Admin Credentials

After running the seed script, use these credentials to log in:

- **Username**: `superadmin`
- **Email**: `superadmin@badcustomerdb.com`
- **Password**: `SuperAdmin123!`

⚠️ **IMPORTANT**: Change the default password after first login!

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Create new user (protected)
- `GET /api/auth/me` - Get current user info (protected)

### Customer Management
- `POST /api/customers/add` - Add new customer (protected)
- `GET /api/customers/search` - Search customers (protected)

### User Management
- `GET /api/users` - Get all users (admin only)
- `DELETE /api/users` - Delete user (super admin only)

## Pages

- `/login` - Login page
- `/dashboard` - Main dashboard
- `/add-customer` - Add new customer form
- `/search` - Search customers
- `/admin/users` - User management (admin only)

## Database Schema

### User Schema
```javascript
{
  username: String (unique, required),
  email: String (unique, required),
  password: String (hashed, required),
  role: Enum ["superadmin", "admin", "branch"],
  createdAt: Date
}
```

### Customer Schema
```javascript
{
  fullName: String (required),
  mobileNumber: String (required),
  idNumber: String (required),
  photoUrl: String (Cloudinary URL, required),
  credibility: "Bad" (default),
  notes: String (required),
  createdBy: ObjectId (User reference),
  createdAt: Date
}
```

## Role Permissions

| Action | Super Admin | Admin | Branch |
|--------|-------------|-------|--------|
| Create Admin Users | ✅ | ❌ | ❌ |
| Create Branch Users | ✅ | ✅ | ❌ |
| Delete Users | ✅ | ❌ | ❌ |
| Add Customers | ✅ | ✅ | ✅ |
| Search Customers | ✅ | ✅ | ✅ |
| Delete Customers | ❌ | ❌ | ❌ |

## Development

```bash
# Test system configuration
npm run test

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linting
npm run lint

# Seed super admin
npm run seed
```

## Security Considerations

1. **Change default passwords** immediately after setup
2. **Use strong JWT secrets** in production
3. **Enable HTTPS** in production
4. **Regularly rotate JWT secrets**
5. **Monitor user activities**
6. **Keep dependencies updated**

## Production Deployment

1. Set up environment variables on your hosting platform
2. Ensure MongoDB Atlas is configured for production
3. Set up Cloudinary for production use
4. Configure proper CORS settings
5. Enable HTTPS
6. Set up monitoring and logging

## Support

For issues and questions, please refer to the documentation or create an issue in the repository.
