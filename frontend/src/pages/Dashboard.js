/**
 * Dashboard Page
 * Role-based dashboard with key metrics and quick actions
 */

import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import { Users, FolderKanban, FileText, TrendingUp, Plus } from 'lucide-react';
import Layout from '../components/layout/Layout';

const Dashboard = () => {
  const { user } = useAuth();

  const stats = [
    {
      title: 'Total Beneficiaries',
      value: '0',
      change: '+0%',
      icon: Users,
      color: 'blue',
    },
    {
      title: 'Active Projects',
      value: '0',
      change: '+0%',
      icon: FolderKanban,
      color: 'green',
    },
    {
      title: 'Pending Applications',
      value: '0',
      change: '-0%',
      icon: FileText,
      color: 'orange',
    },
    {
      title: 'Success Rate',
      value: '0%',
      change: '+0%',
      icon: TrendingUp,
      color: 'purple',
    },
  ];

  const quickActions = [
    {
      title: 'Register Beneficiary',
      description: 'Add new beneficiary to the system',
      link: '/beneficiaries/register',
      icon: Plus,
      color: 'blue',
      roles: ['central_admin', 'state_officer', 'district_officer', 'field_worker'],
    },
    {
      title: 'View Applications',
      description: 'Review pending applications',
      link: '/applications',
      icon: FileText,
      color: 'green',
      roles: ['central_admin', 'state_officer', 'district_officer', 'field_worker', 'beneficiary'],
    },
    {
      title: 'Analytics',
      description: 'View detailed analytics',
      link: '/analytics',
      icon: TrendingUp,
      color: 'purple',
      roles: ['central_admin', 'state_officer', 'district_officer'],
    },
  ];

  return (
    <Layout>
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome back, {user?.name}!
        </h1>
        <p className="text-gray-600">
          Role: <span className="font-medium capitalize">{user?.role?.replace('_', ' ')}</span>
          {user?.state && ` | ${user.district ? `${user.district}, ` : ''}${user.state}`}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 bg-${stat.color}-100 rounded-lg`}>
                <stat.icon className={`w-6 h-6 text-${stat.color}-600`} />
              </div>
              <span className={`text-sm font-medium ${
                stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'
              }`}>
                {stat.change}
              </span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</h3>
            <p className="text-sm text-gray-600">{stat.title}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {quickActions.map((action, index) => (
            <Link
              key={index}
              to={action.link}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
            >
              <div className={`w-12 h-12 bg-${action.color}-100 rounded-lg flex items-center justify-center mb-4`}>
                <action.icon className={`w-6 h-6 text-${action.color}-600`} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{action.title}</h3>
              <p className="text-sm text-gray-600">{action.description}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Activity (Placeholder) */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
        <div className="bg-white rounded-lg shadow-md p-6">
          <p className="text-gray-600 text-center py-8">
            No recent activity to display.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
