/**
 * Beneficiary Details Page
 * View detailed information about a specific beneficiary
 */

import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Layout from '../components/layout/Layout';

const BeneficiaryDetails = () => {
  const { id } = useParams();

  return (
    <Layout>
      <div>
        <div className="mb-6">
          <Link
            to="/beneficiaries"
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Beneficiaries
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Beneficiary Details
          </h1>
          <p className="text-gray-600">ID: {id}</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <p className="text-gray-600 text-center py-12">
            Beneficiary details view will be implemented in Phase 3.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export default BeneficiaryDetails;
