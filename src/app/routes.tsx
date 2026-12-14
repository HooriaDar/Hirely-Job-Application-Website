import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { RequireRole } from './components/common';
import { Landing } from './pages/public/Landing';
import { EmployerRegister, ForgotPassword, Login, ResetPassword, StudentSignup } from './pages/public/Auth';
import { HelpPage, NotFound, PrivacyAccept, PrivacyPage } from './pages/public/Info';
import { Search } from './pages/student/Search';
import { ApplyPage, ListingDetailPage } from './pages/student/Listing';
import { Tracker } from './pages/student/Tracker';
import { Mentors } from './pages/student/Mentors';
import { Community, Thread } from './pages/student/Community';
import { EmployerListings, EmployerStatus, ListingApplications, ListingForm } from './pages/employer/Employer';
import { AdminPage } from './pages/admin/Admin';
import { Settings } from './pages/Settings';

const student = (el: React.ReactNode) => <RequireRole roles={['student']}>{el}</RequireRole>;
const approvedEmployer = (el: React.ReactNode) => <RequireRole roles={['employer']} approvedEmployer>{el}</RequireRole>;

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      // Visitors
      { index: true, Component: Landing },
      { path: 'login', Component: Login },
      { path: 'signup', Component: StudentSignup },
      { path: 'register-employer', Component: EmployerRegister },
      { path: 'forgot-password', Component: ForgotPassword },
      { path: 'reset-password', Component: ResetPassword },
      { path: 'privacy', Component: PrivacyPage },
      { path: 'privacy/accept', Component: PrivacyAccept },
      { path: 'help', Component: HelpPage },

      // Students
      { path: 'jobs', element: student(<Search />) },
      { path: 'jobs/:id', element: student(<ListingDetailPage />) },
      { path: 'jobs/:id/apply', element: student(<ApplyPage />) },
      { path: 'tracker', element: student(<Tracker />) },
      { path: 'mentors', element: student(<Mentors />) },

      // Students and the administrator (moderation)
      { path: 'community', element: <RequireRole roles={['student', 'admin']}><Community /></RequireRole> },
      { path: 'community/:id', element: <RequireRole roles={['student', 'admin']}><Thread /></RequireRole> },

      // Employers
      { path: 'employer/status', element: <RequireRole roles={['employer']}><EmployerStatus /></RequireRole> },
      { path: 'employer/listings', element: approvedEmployer(<EmployerListings />) },
      { path: 'employer/listings/new', element: approvedEmployer(<ListingForm />) },
      { path: 'employer/listings/:id/edit', element: approvedEmployer(<ListingForm />) },
      { path: 'employer/listings/:id/applications', element: approvedEmployer(<ListingApplications />) },

      // Administrator
      { path: 'admin', element: <RequireRole roles={['admin']}><AdminPage /></RequireRole> },

      // Every signed-in role
      { path: 'settings', element: <RequireRole roles={['student', 'employer', 'admin']}><Settings /></RequireRole> },

      { path: '*', Component: NotFound },
    ],
  },
]);
