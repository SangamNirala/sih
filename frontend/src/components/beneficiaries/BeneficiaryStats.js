import React from 'react';
import { Users, CheckCircle, Clock, TrendingUp } from 'lucide-react';

const BeneficiaryStats = ({ stats, onCardClick }) => {
  if (!stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white p-6 rounded-lg shadow-sm border animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: 'Total Beneficiaries',
      value: stats.total_count || 0,
      icon: Users,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      bgColor: 'bg-blue-50',
      filter: null,
    },
    {
      title: 'Pending Verification',
      value: stats.by_verification?.pending || 0,
      icon: Clock,
      color: 'bg-orange-500',
      textColor: 'text-orange-600',
      bgColor: 'bg-orange-50',
      percentage: stats.total_count > 0 ? Math.round(((stats.by_verification?.pending || 0) / stats.total_count) * 100) : 0,
      filter: { verification_status: 'pending' },
    },
    {
      title: 'Verified',
      value: stats.by_verification?.verified || 0,
      icon: CheckCircle,
      color: 'bg-green-500',
      textColor: 'text-green-600',
      bgColor: 'bg-green-50',
      filter: { verification_status: 'verified' },
    },
    {
      title: 'Avg Eligibility Score',
      value: stats.avg_eligibility_score || 0,
      icon: TrendingUp,
      color: 'bg-purple-500',
      textColor: 'text-purple-600',
      bgColor: 'bg-purple-50',
      isScore: true,
      filter: null,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <div
            key={index}
            onClick={() => card.filter && onCardClick && onCardClick(card.filter)}
            className={`bg-white p-6 rounded-lg shadow-sm border transition-all ${
              card.filter ? 'cursor-pointer hover:shadow-md hover:scale-105' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{card.title}</p>
                <p className="text-3xl font-bold text-gray-900">
                  {card.isScore ? card.value.toFixed(1) : card.value}
                </p>
                {card.percentage !== undefined && (
                  <p className="text-xs text-gray-500 mt-1">{card.percentage}% of total</p>
                )}
              </div>
              <div className={`p-3 rounded-full ${card.bgColor}`}>
                <Icon className={`h-6 w-6 ${card.textColor}`} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default BeneficiaryStats;