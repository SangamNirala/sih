/**
 * Sidebar Component
 * Side navigation with role-based menu items
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  FileText,
  FileCheck,
  Upload,
  BarChart3,
  FileSpreadsheet,
  ChevronRight,
  Sparkles,
  Shield,
} from 'lucide-react';

const Sidebar = () => {
  const { user, hasRole } = useAuth();
  const location = useLocation();

  const menuItems = [
    {
      title: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      roles: ['central_admin', 'state_officer', 'district_officer', 'field_worker', 'beneficiary'],
    },
    {
      title: 'Beneficiaries',
      icon: Users,
      roles: ['central_admin', 'state_officer', 'district_officer', 'field_worker'],
      subItems: [
        { title: 'All Beneficiaries', path: '/beneficiaries' },
        { title: 'Register New', path: '/beneficiaries/register' },
      ],
    },
    {
      title: 'Projects',
      path: '/projects',
      icon: FolderKanban,
      roles: ['central_admin', 'state_officer', 'district_officer'],
    },
    {
      title: 'Applications',
      path: '/applications',
      icon: FileCheck,
      roles: ['central_admin', 'state_officer', 'district_officer', 'field_worker', 'beneficiary'],
    },
    {
      title: 'Documents',
      path: '/documents',
      icon: Upload,
      roles: ['central_admin', 'state_officer', 'district_officer', 'field_worker', 'beneficiary'],
    },
    {
      title: 'Analytics',
      path: '/analytics',
      icon: BarChart3,
      roles: ['central_admin', 'state_officer', 'district_officer'],
    },
    {
      title: 'AI Query',
      path: '/ai-query',
      icon: Sparkles,
      roles: ['central_admin', 'state_officer', 'district_officer', 'field_worker'],
    },
    {
      title: 'Fraud Alerts',
      path: '/fraud-alerts',
      icon: Shield,
      roles: ['central_admin', 'state_officer', 'district_officer'],
    },
    {
      title: 'Reports',
      path: '/reports',
      icon: FileSpreadsheet,
      roles: ['central_admin', 'state_officer', 'district_officer'],
    },
  ];

  // Filter menu items based on user role
  const filteredMenuItems = menuItems.filter((item) =>
    hasRole(item.roles)
  );

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
      <nav className="py-6 px-3">
        <div className="space-y-1">
          {filteredMenuItems.map((item, index) => (
            <div key={index}>
              {item.subItems ? (
                // Menu item with submenu
                <div className="mb-2">
                  <div className="flex items-center px-3 py-2 text-sm font-medium text-gray-700">
                    <item.icon className="w-5 h-5 mr-3 text-gray-400" />
                    {item.title}
                  </div>
                  <div className="ml-8 space-y-1">
                    {item.subItems.map((subItem, subIndex) => (
                      <Link
                        key={subIndex}
                        to={subItem.path}
                        className={`flex items-center px-3 py-2 text-sm rounded-lg transition-colors ${
                          isActive(subItem.path)
                            ? 'bg-blue-50 text-blue-700 font-medium'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4 mr-2" />
                        {subItem.title}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                // Regular menu item
                <Link
                  to={item.path}
                  className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    isActive(item.path)
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <item.icon className="w-5 h-5 mr-3" />
                  {item.title}
                </Link>
              )}
            </div>
          ))}
        </div>
      </nav>

      {/* User Info in Sidebar */}
      {user && (
        <div className="absolute bottom-0 w-64 p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
              <p className="text-xs text-gray-500 truncate">
                {user.state && user.district
                  ? `${user.district}, ${user.state}`
                  : user.state || 'All India'}
              </p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
