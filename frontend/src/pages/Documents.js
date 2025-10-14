/**
 * Documents Page
 * Document management and upload
 */

import React from 'react';
import { Upload } from 'lucide-react';
import Layout from '../components/layout/Layout';

const Documents = () => {
  return (
    <Layout>
      <div>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Documents</h1>
            <p className="text-gray-600">Manage and verify beneficiary documents</p>
          </div>
          <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center">
            <Upload className="w-5 h-5 mr-2" />
            Upload Document
          </button>
        </div>

        {/* Documents List */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-gray-600 text-center py-12">
            Document management will be implemented in Phase 3.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export default Documents;
