/**
 * Analytics Page
 * Analytics dashboard with charts and insights
 */

import React from 'react';
import { TrendingUp } from 'lucide-react';
import Layout from '../components/layout/Layout';

const Analytics = () => {
  return (
    <Layout>
      <div>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics</h1>
          <p className="text-gray-600">Real-time insights and performance metrics</p>
        </div>

        {/* Analytics Dashboard */}
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="text-center py-12">
            <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">
              Analytics dashboard will be implemented in Phase 7.
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Analytics;
