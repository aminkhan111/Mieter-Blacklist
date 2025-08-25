# 🤝 Contributing to Bad Customer Database

Thank you for your interest in contributing to the Bad Customer Database project! This document provides guidelines and information for contributors.

## 📋 Table of Contents
- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Pull Request Process](#pull-request-process)
- [Coding Standards](#coding-standards)
- [Testing](#testing)

## 📜 Code of Conduct

This project adheres to a code of conduct. By participating, you are expected to uphold this code:

- Use welcoming and inclusive language
- Be respectful of differing viewpoints and experiences
- Gracefully accept constructive criticism
- Focus on what is best for the community
- Show empathy towards other community members

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Git
- MongoDB Atlas account
- Cloudinary account

### Fork and Clone
1. Fork the repository on GitHub
2. Clone your fork locally:
   ```bash
   git clone https://github.com/YOUR-USERNAME/Bad-Customer-db.git
   cd Bad-Customer-db
   ```

## 🛠️ Development Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Setup**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your credentials
   ```

3. **Database Setup**
   ```bash
   npm run seed
   ```

4. **Run Tests**
   ```bash
   npm run test
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```

## 🔄 Making Changes

### Branch Naming
Use descriptive branch names:
- `feature/add-user-profile`
- `fix/login-validation`
- `docs/update-readme`
- `refactor/auth-middleware`

### Commit Messages
Follow conventional commit format:
```
type(scope): description

feat(auth): add password reset functionality
fix(search): resolve pagination issue
docs(readme): update installation instructions
style(ui): improve button styling
refactor(api): optimize database queries
test(auth): add login validation tests
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

## 📝 Pull Request Process

1. **Create Feature Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make Changes**
   - Write clean, readable code
   - Add tests for new functionality
   - Update documentation if needed

3. **Test Your Changes**
   ```bash
   npm run test
   npm run build
   npm run lint
   ```

4. **Commit Changes**
   ```bash
   git add .
   git commit -m "feat(scope): your descriptive message"
   ```

5. **Push to Your Fork**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **Create Pull Request**
   - Go to GitHub and create a PR
   - Use the PR template
   - Link related issues
   - Add screenshots if UI changes

### PR Requirements
- [ ] Tests pass
- [ ] Code follows style guidelines
- [ ] Documentation updated
- [ ] No merge conflicts
- [ ] Descriptive title and description

## 🎨 Coding Standards

### TypeScript
- Use TypeScript for all new code
- Define proper interfaces and types
- Avoid `any` type when possible

### React/Next.js
- Use functional components with hooks
- Follow React best practices
- Use Next.js App Router conventions

### Styling
- Use Tailwind CSS classes
- Follow responsive design principles
- Maintain consistent spacing and colors

### API Routes
- Follow RESTful conventions
- Include proper error handling
- Validate input data
- Use appropriate HTTP status codes

### File Structure
```
src/
├── app/                 # Next.js App Router
├── lib/                 # Utility functions
├── models/              # Database models
├── types/               # TypeScript types
└── middleware.ts        # Route middleware
```

## 🧪 Testing

### Running Tests
```bash
npm run test          # Run all tests
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Run with coverage report
```

### Test Types
- **Unit Tests**: Test individual functions
- **Integration Tests**: Test API endpoints
- **System Tests**: Test complete workflows

### Writing Tests
- Write tests for new features
- Test both success and error cases
- Use descriptive test names
- Mock external dependencies

## 🐛 Bug Reports

When reporting bugs, include:
- Clear description of the issue
- Steps to reproduce
- Expected vs actual behavior
- Environment details
- Screenshots if applicable

## 💡 Feature Requests

For new features:
- Describe the problem it solves
- Explain the proposed solution
- Consider alternative approaches
- Discuss potential impact

## 📚 Documentation

- Update README.md for new features
- Add inline code comments
- Update API documentation
- Include examples where helpful

## 🏷️ Release Process

1. Update version in package.json
2. Update CHANGELOG.md
3. Create release tag
4. Deploy to production

## ❓ Questions?

- Check existing issues and discussions
- Ask in GitHub Discussions
- Contact maintainers

## 🙏 Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes
- Project documentation

Thank you for contributing to Bad Customer Database! 🎉
