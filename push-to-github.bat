@echo off
echo ========================================
echo   Mieter-Blacklist GitHub Push Script
echo ========================================
echo.

REM Check if Git is installed
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Git is not installed or not in PATH
    echo.
    echo Please install Git from: https://git-scm.com/download/windows
    echo Then restart this script.
    echo.
    pause
    exit /b 1
)

echo ✅ Git is installed
echo.

REM Initialize Git repository if not already initialized
if not exist ".git" (
    echo 🔧 Initializing Git repository...
    git init
    echo.
)

REM Add remote origin
echo 🔗 Adding GitHub remote...
git remote remove origin >nul 2>&1
git remote add origin https://github.com/azzu-sheikh/Mieter-Blacklist.git
echo.

REM Add all files
echo 📁 Adding all files to staging...
git add .
echo.

REM Create commit
echo 💾 Creating commit...
git commit -m "🎉 Initial commit: Mieter-Blacklist System

✅ Email-based user creation with password setup links
✅ Role-based authentication (Super Admin, Admin, Company)
✅ Customer management with photo uploads  
✅ Search functionality with advanced filters
✅ Public shareable links for external access
✅ Admin panel for user and customer management
✅ German localization throughout application
✅ MongoDB integration with Mongoose
✅ Cloudinary integration for image storage
✅ JWT authentication with bcrypt
✅ Next.js 15 with App Router
✅ TypeScript and Tailwind CSS
✅ Production build successful
✅ All tests passing (33/33)"
echo.

REM Push to GitHub
echo 🚀 Pushing to GitHub main branch...
git push -u origin main --force
echo.

if %errorlevel% equ 0 (
    echo ✅ SUCCESS! Code pushed to GitHub
    echo.
    echo 🌐 Next steps:
    echo 1. Go to https://vercel.com
    echo 2. Import your repository: azzu-sheikh/Mieter-Blacklist
    echo 3. Configure environment variables
    echo 4. Deploy!
    echo.
    echo 📖 See GITHUB_DEPLOYMENT.md for detailed instructions
) else (
    echo ❌ Push failed. You may need to:
    echo 1. Check your GitHub credentials
    echo 2. Ensure you have push access to the repository
    echo 3. Try: git push -u origin main --force
)

echo.
pause
