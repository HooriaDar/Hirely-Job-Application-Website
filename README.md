# Hirely - Job Application Platform

A modern, full-featured job application platform built with React, TypeScript, and Vite. This application provides a complete job search and application tracking experience with mentorship and community features.

## 📋 Overview

Hirely is a comprehensive job application management system that helps job seekers find opportunities, track their applications, connect with mentors, and engage with a community of fellow job seekers. The platform features a clean, modern UI built with shadcn/ui components and Material-UI.

## ✨ Features

### Core Features
- **Job Search & Discovery**: Browse and search for job opportunities with detailed listings
- **Job Applications**: Apply directly through the platform with an integrated application form
- **Application Tracker**: Track all your job applications in one centralized dashboard
- **Job Details**: View comprehensive job information including requirements, responsibilities, and company details

### Community & Support
- **Mentorship Program**: Connect with experienced professionals for career guidance
- **Community Forum**: Engage with other job seekers, share experiences, and get advice
- **Support Center**: Access help resources and get assistance when needed
- **FAQ Section**: Find answers to common questions

### User Management
- **User Authentication**: Secure login and signup functionality
- **Account Settings**: Manage your profile and preferences
- **Personalized Experience**: Customized content based on user preferences

### Additional Features
- **Responsive Design**: Fully responsive interface that works on all devices
- **Dark Mode**: Built-in theme switching support
- **Interactive UI**: Smooth animations and transitions powered by Framer Motion
- **Accessibility**: Built with accessibility in mind using Radix UI primitives

## 🛠️ Tech Stack

### Frontend Framework
- **React 18.3.1**: Modern React with hooks and functional components
- **TypeScript**: Type-safe development
- **Vite 6.3.5**: Lightning-fast build tool and dev server

### UI Libraries
- **Tailwind CSS 4.1.12**: Utility-first CSS framework
- **shadcn/ui**: Re-usable components built with Radix UI
- **Material-UI 7.3.5**: Material Design components
- **Radix UI**: Unstyled, accessible UI primitives
- **Lucide React**: Beautiful icon set

### State & Routing
- **React Router 7.13.0**: Client-side routing
- **React Hook Form 7.55.0**: Form state management and validation

### Animations & Interactions
- **Framer Motion**: Smooth animations and transitions
- **Canvas Confetti**: Celebration animations
- **React DnD**: Drag and drop functionality

### Additional Libraries
- **date-fns**: Date manipulation and formatting
- **Recharts**: Chart and data visualization components
- **Sonner**: Toast notifications
- **Embla Carousel**: Touch-friendly carousel component

## 📦 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js**: Version 16.x or higher
- **npm** or **pnpm**: Package manager

## 🚀 Installation

1. **Clone or extract the repository**
   ```bash
   cd Job\ application\ website
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```
   Or if using pnpm:
   ```bash
   pnpm install
   ```

## 💻 Development

### Start Development Server
```bash
npm run dev
```
The application will be available at `http://localhost:5173` (or another port if 5173 is in use).

### Build for Production
```bash
npm run build
```
This will create an optimized production build in the `dist` directory.

### Preview Production Build
After building, you can preview the production build locally:
```bash
npm run preview
```

## 📁 Project Structure

```
Job application website/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── ui/           # Reusable UI components (shadcn/ui)
│   │   │   ├── figma/        # Figma-exported components
│   │   │   └── Layout.tsx    # Main layout wrapper
│   │   ├── contexts/         # React contexts (Theme, etc.)
│   │   ├── data/            # Static data and constants
│   │   ├── pages/           # Page components
│   │   ├── App.tsx          # Root application component
│   │   └── routes.tsx       # Route definitions
│   ├── assets/              # Static assets (images, fonts, etc.)
│   ├── styles/              # Global styles and CSS
│   └── main.tsx            # Application entry point
├── dist/                    # Production build output
├── guidelines/              # Design system guidelines
├── index.html              # HTML entry point
├── vite.config.ts          # Vite configuration
├── postcss.config.mjs      # PostCSS configuration
├── package.json            # Dependencies and scripts
└── README.md              # Project documentation
```

## 🗺️ Application Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | Home | Landing page with job listings |
| `/jobs/:id` | JobDetail | Detailed job information |
| `/jobs/:id/apply` | JobApplication | Job application form |
| `/tracker` | ApplicationTracker | Track submitted applications |
| `/mentorship` | Mentorship | Find and connect with mentors |
| `/community` | Community | Community forum and discussions |
| `/about` | About | About the platform |
| `/contact` | Contact | Contact information and form |
| `/faq` | FAQ | Frequently asked questions |
| `/support` | Support | Help and support resources |
| `/account` | AccountSettings | User account settings |
| `/login` | Login | User authentication |
| `/signup` | Signup | New user registration |

## 🎨 Design System

This project uses a custom design system based on shadcn/ui components with Tailwind CSS. The design includes:
- Consistent color palette with theme support
- Typography scale for responsive text
- Spacing and sizing utilities
- Accessible component variants
- Dark mode support via `next-themes`

## 🔧 Configuration

### Vite Configuration
The project uses Vite with React plugin and Tailwind CSS integration. Configuration can be modified in `vite.config.ts`.

### Tailwind Configuration
Tailwind CSS v4 is configured through PostCSS. Custom styles and theme extensions can be added in the `src/styles/` directory.

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you would like to change.

When contributing:
1. Make changes to your local copy
2. Test thoroughly before submitting
3. Document any significant updates
4. Follow the design system guidelines to maintain consistency

## 📄 License

This project was generated from a Figma design. See `ATTRIBUTIONS.md` for component attribution details.

## 🔗 Links

This project was initially based on a Figma prototype, but has since been significantly modified and extended in code. The current implementation may differ from the original design.
- Original Figma Design: [Job Application Website](https://www.figma.com/design/OKCNqVwsFPmHAc5vByE6h2/Job-application-website)

## 🐛 Known Issues

- Ensure all dependencies are installed before running the development server
- Some features may require backend API integration for full functionality
- Authentication is currently frontend-only (UI implementation)

## 📞 Support

For issues or questions:
1. Check the FAQ page in the application
2. Review the guidelines in `guidelines/Guidelines.md`
3. Contact the development team

## 🎯 Future Enhancements

Potential areas for expansion:
- Backend API integration
- Real authentication system
- Email notifications
- Resume upload and parsing
- Job recommendations algorithm
- Interview scheduling
- Salary insights
- Company reviews

---

**Built using React, TypeScript, and modern web technologies**