/**
 * Project Info Card Component
 * Reusable card for displaying project information
 */

import React from 'react';

const ProjectInfoCard = ({ title, children, className = '', icon: Icon }) => {
  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      {title && (
        <div className="flex items-center gap-2 mb-4">
          {Icon && <Icon className="w-5 h-5 text-blue-600" />}
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        </div>
      )}
      <div className="space-y-3">
        {children}
      </div>
    </div>
  );
};

export const InfoRow = ({ label, value, icon: Icon }) => {
  return (
    <div className="flex items-start gap-3">
      {Icon && <Icon className="w-5 h-5 text-gray-400 mt-0.5" />}
      <div className="flex-1">
        <p className="text-sm text-gray-600">{label}</p>
        <p className="text-base text-gray-900 font-medium">{value || 'N/A'}</p>
      </div>
    </div>
  );
};

export default ProjectInfoCard;
