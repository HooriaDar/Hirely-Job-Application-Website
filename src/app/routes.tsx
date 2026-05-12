import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { Home } from "./pages/Home";
import { JobDetail } from "./pages/JobDetail";
import { JobApplication } from "./pages/JobApplication";
import { ApplicationTracker } from "./pages/ApplicationTracker";
import { Mentorship } from "./pages/Mentorship";
import { Community } from "./pages/Community";
import { About } from "./pages/About";
import { Contact } from "./pages/Contact";
import { FAQ } from "./pages/FAQ";
import { Login } from "./pages/Login";
import { Signup } from "./pages/Signup";
import { NotFound } from "./pages/NotFound";
import { AccountSettings } from "./pages/AccountSettings";
import { Support } from "./pages/Support";
import { SavedJobs } from "./pages/SavedJobs";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Home },
      { path: "jobs/:id", Component: JobDetail },
      { path: "jobs/:id/apply", Component: JobApplication },
      { path: "tracker", Component: ApplicationTracker },
      { path: "saved", Component: SavedJobs },
      { path: "mentorship", Component: Mentorship },
      { path: "community", Component: Community },
      { path: "about", Component: About },
      { path: "contact", Component: Contact },
      { path: "faq", Component: FAQ },
      { path: "support", Component: Support },
      { path: "account", Component: AccountSettings },
      { path: "*", Component: NotFound },
    ],
  },
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/signup",
    Component: Signup,
  },
]);
