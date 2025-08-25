# 🚀 Deployment Guide

This guide covers deploying the Bad Customer Database to various platforms.

## 📋 Pre-Deployment Checklist

### ✅ Required Steps
- [ ] Change `JWT_SECRET` to a secure production value
- [ ] Update `NEXTAUTH_URL` to your production domain
- [ ] Generate new `NEXTAUTH_SECRET` for production
- [ ] Verify MongoDB Atlas is configured for production
- [ ] Confirm Cloudinary settings are production-ready
- [ ] Run `npm run build` to ensure clean build
- [ ] Run `npm run test` to verify all tests pass

### 🔐 Security Updates
```env
# Production Environment Variables
JWT_SECRET=your-super-secure-production-jwt-secret-key-here
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=your-production-nextauth-secret
```

## 🌐 Platform-Specific Deployment

### Vercel (Recommended)

1. **Connect Repository**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Select the `bad-customer-db` folder as root

2. **Environment Variables**
   Add these in Vercel dashboard:
   ```
   MONGODB_URI=mongodb+srv://...
   JWT_SECRET=your-production-secret
   JWT_EXPIRES_IN=7d
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret
   NEXTAUTH_URL=https://your-app.vercel.app
   NEXTAUTH_SECRET=your-nextauth-secret
   ```

3. **Deploy**
   - Click "Deploy"
   - Automatic deployments on every push

### Netlify

1. **Build Settings**
   ```
   Build command: npm run build
   Publish directory: .next
   ```

2. **Environment Variables**
   Add the same variables as Vercel in Netlify dashboard

3. **Deploy**
   - Connect GitHub repository
   - Configure build settings
   - Deploy

### Railway

1. **Connect Repository**
   - Go to [railway.app](https://railway.app)
   - Create new project from GitHub

2. **Environment Variables**
   Add production environment variables

3. **Deploy**
   - Railway auto-detects Next.js
   - Automatic deployment

### Heroku

1. **Create Procfile**
   ```
   web: npm start
   ```

2. **Deploy**
   ```bash
   heroku create your-app-name
   heroku config:set MONGODB_URI=your-mongodb-uri
   heroku config:set JWT_SECRET=your-jwt-secret
   # Add other environment variables
   git push heroku main
   ```

## 🗄️ Database Setup

### MongoDB Atlas Production

1. **Create Production Cluster**
   - Use M2 or higher for production
   - Enable backup
   - Configure network access

2. **Security**
   - Create dedicated database user
   - Use strong passwords
   - Whitelist specific IPs

3. **Connection String**
   ```
   mongodb+srv://username:password@cluster.mongodb.net/bad-customer-db?retryWrites=true&w=majority
   ```

## ☁️ Cloudinary Production

1. **Upgrade Plan** (if needed)
2. **Configure Upload Presets**
3. **Set up Auto-backup**
4. **Monitor Usage**

## 🔒 Security Checklist

- [ ] Use HTTPS in production
- [ ] Set secure JWT secrets
- [ ] Configure CORS properly
- [ ] Enable rate limiting
- [ ] Set up monitoring
- [ ] Regular security updates

## 📊 Monitoring & Maintenance

### Recommended Tools
- **Vercel Analytics** (if using Vercel)
- **MongoDB Atlas Monitoring**
- **Cloudinary Usage Dashboard**
- **Error tracking** (Sentry, LogRocket)

### Regular Tasks
- Monitor database usage
- Check Cloudinary storage
- Update dependencies
- Review user activities
- Backup database

## 🚨 Troubleshooting

### Common Issues

1. **Build Failures**
   - Check environment variables
   - Verify dependencies
   - Review build logs

2. **Database Connection**
   - Verify MongoDB URI
   - Check network access
   - Confirm credentials

3. **Image Upload Issues**
   - Verify Cloudinary credentials
   - Check upload limits
   - Review API quotas

### Support
- Check deployment platform docs
- Review application logs
- Test locally first
- Contact support if needed

## 🎯 Performance Optimization

- Enable CDN
- Optimize images
- Use caching strategies
- Monitor response times
- Scale as needed

---

**Your Bad Customer Database is now ready for production! 🚀**
