/**
 * Footer Component
 * Application footer with copyright and links
 */

import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="px-6 py-4">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-2 md:space-y-0">
          {/* Copyright */}
          <div className="text-sm text-gray-600">
            © {currentYear} PM-AJAY GIA. All rights reserved.
          </div>

          {/* Links */}
          <div className="flex items-center space-x-6">
            <Link
              to="/about"
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              About PM-AJAY
            </Link>
            <Link
              to="/help"
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Help & Support
            </Link>
            <Link
              to="/privacy"
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms"
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Terms of Service
            </Link>
          </div>

          {/* Version */}
          <div className="text-sm text-gray-500">
            Version 1.0.0
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
