/**
 * Beneficiaries List Page
 * View and manage all beneficiaries
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import Layout from '../components/layout/Layout';

const Beneficiaries = () => {
  return (
    <Layout>
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Beneficiaries</h1>
            <p className="text-gray-600">Manage and track all registered beneficiaries</p>
          </div>
          <Link
            to="/beneficiaries/register"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <Plus className="w-5 h-5 mr-2" />
            Register New
          </Link>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search beneficiaries..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
              Filters
            </button>
          </div>
        </div>

        {/* Beneficiaries List */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-gray-600 text-center py-12">
            No beneficiaries found. Start by registering a new beneficiary.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export default Beneficiaries;
