/**
 * Applications Page
 * View and manage application workflow
 */

import React from 'react';
import { Search } from 'lucide-react';
import Layout from '../components/layout/Layout';

const Applications = () => {
  return (
    <Layout>
      <div>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Applications</h1>
          <p className="text-gray-600">Manage application workflow and approvals</p>
        </div>

        {/* Search Bar */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search applications..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Applications Workflow */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-gray-600 text-center py-12">
            Application workflow will be implemented in Phase 6.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export default Applications;
