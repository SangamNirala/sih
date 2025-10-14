/**
 * Reports Page
 * Generate and download reports
 */

import React from 'react';
import { FileSpreadsheet } from 'lucide-react';
import Layout from '../components/layout/Layout';

const Reports = () => {
  return (
    <Layout>
      <div>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Reports</h1>
          <p className="text-gray-600">Generate custom reports and export data</p>
        </div>

        {/* Reports List */}
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="text-center py-12">
            <FileSpreadsheet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">
              Report generation will be implemented in Phase 8.
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Reports;
