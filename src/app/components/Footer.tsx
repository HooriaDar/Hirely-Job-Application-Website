import { Link } from 'react-router';
import { Facebook, Twitter, Linkedin, Instagram } from 'lucide-react';
import hirelyLogo from '../../assets/hirely-logo.svg';

export function Footer() {
  return (
    <footer className="bg-sidebar text-sidebar-foreground mt-auto border-t">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="rounded-xl bg-white/95 px-2 py-1 shadow-sm dark:bg-white">
                <img src={hirelyLogo} alt="Hirely" className="h-14 w-44 object-contain object-left" />
              </span>
            </div>
            <p className="text-sm mb-4">
              Verified student-friendly jobs with real pay, flexible schedules, and built-in support.
            </p>
            <div className="flex gap-3">
              <a href="#" className="hover:text-sidebar-primary transition-colors">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="hover:text-sidebar-primary transition-colors">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="hover:text-sidebar-primary transition-colors">
                <Linkedin className="w-5 h-5" />
              </a>
              <a href="#" className="hover:text-sidebar-primary transition-colors">
                <Instagram className="w-5 h-5" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-sidebar-foreground mb-4">For Students</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-sidebar-primary transition-colors">
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link to="/tracker" className="hover:text-sidebar-primary transition-colors">
                  Track Applications
                </Link>
              </li>
              <li>
                <Link to="/mentorship" className="hover:text-sidebar-primary transition-colors">
                  Find a Mentor
                </Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-sidebar-primary transition-colors">
                  Join Community
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sidebar-foreground mb-4">Resources</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/faq" className="hover:text-sidebar-primary transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-sidebar-primary transition-colors">
                  Safety Guide
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-sidebar-primary transition-colors">
                  Resume Tips
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-sidebar-primary transition-colors">
                  Interview Prep
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sidebar-foreground mb-4">Company</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-sidebar-primary transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-sidebar-primary transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-sidebar-primary transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-sidebar-primary transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 text-sm text-center">
          <p>&copy; 2026 Hirely. All rights reserved. Built for students, by students.</p>
        </div>
      </div>
    </footer>
  );
}
