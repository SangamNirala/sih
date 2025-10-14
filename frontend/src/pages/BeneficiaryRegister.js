/**
 * Beneficiary Registration Page
 * Multi-step form for registering new beneficiaries
 */

import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Layout from '../components/layout/Layout';

const BeneficiaryRegister = () => {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link
            to="/beneficiaries"
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Beneficiaries
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Register New Beneficiary</h1>
          <p className="text-gray-600">Complete the form to register a new beneficiary</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <p className="text-gray-600 text-center py-12">
            Beneficiary registration form will be implemented in Phase 3.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export default BeneficiaryRegister;
