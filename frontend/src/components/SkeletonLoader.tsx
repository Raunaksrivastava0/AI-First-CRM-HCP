import React from 'react';

interface SkeletonProps {
  count?: number;
}

export const CardSkeleton: React.FC<SkeletonProps> = ({ count = 1 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="p-6 bg-white border border-border-subtle rounded-card shadow-soft space-y-4">
          <div className="flex justify-between items-center">
            <div className="w-1/3 h-5 rounded bg-bg-secondary animate-shimmer" />
            <div className="w-1/5 h-4 rounded bg-bg-secondary animate-shimmer" />
          </div>
          <div className="space-y-2">
            <div className="w-full h-4 rounded bg-bg-secondary animate-shimmer" />
            <div className="w-5/6 h-4 rounded bg-bg-secondary animate-shimmer" />
          </div>
          <div className="flex gap-2 pt-2">
            <div className="w-16 h-6 rounded-full bg-bg-secondary animate-shimmer" />
            <div className="w-16 h-6 rounded-full bg-bg-secondary animate-shimmer" />
          </div>
        </div>
      ))}
    </>
  );
};

export const TableSkeleton: React.FC<SkeletonProps> = ({ count = 5 }) => {
  return (
    <div className="w-full overflow-hidden border border-border-subtle rounded-card bg-white">
      <div className="bg-bg-main border-b border-border-subtle h-12 flex items-center px-6">
        <div className="w-full grid grid-cols-5 gap-4">
          <div className="h-4 bg-bg-secondary rounded animate-shimmer w-1/2" />
          <div className="h-4 bg-bg-secondary rounded animate-shimmer w-1/3" />
          <div className="h-4 bg-bg-secondary rounded animate-shimmer w-2/3" />
          <div className="h-4 bg-bg-secondary rounded animate-shimmer w-1/2" />
          <div className="h-4 bg-bg-secondary rounded animate-shimmer w-1/4" />
        </div>
      </div>
      <div className="divide-y divide-border-subtle">
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="h-16 flex items-center px-6">
            <div className="w-full grid grid-cols-5 gap-4">
              <div className="h-4 bg-bg-secondary rounded animate-shimmer w-3/4" />
              <div className="h-4 bg-bg-secondary rounded animate-shimmer w-2/3" />
              <div className="h-4 bg-bg-secondary rounded animate-shimmer w-1/2" />
              <div className="h-4 bg-bg-secondary rounded animate-shimmer w-4/5" />
              <div className="h-4 bg-bg-secondary rounded animate-shimmer w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const InsightsSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <div className="p-6 bg-white border border-border-subtle rounded-card shadow-soft space-y-4">
          <div className="w-1/4 h-6 rounded bg-bg-secondary animate-shimmer" />
          <div className="w-full h-24 rounded bg-bg-secondary animate-shimmer" />
        </div>
        <div className="p-6 bg-white border border-border-subtle rounded-card shadow-soft space-y-4">
          <div className="w-1/3 h-6 rounded bg-bg-secondary animate-shimmer" />
          <div className="w-full h-40 rounded bg-bg-secondary animate-shimmer" />
        </div>
      </div>
      <div className="space-y-6">
        <div className="p-6 bg-white border border-border-subtle rounded-card shadow-soft space-y-4">
          <div className="w-1/2 h-6 rounded bg-bg-secondary animate-shimmer" />
          <div className="w-full h-48 rounded bg-bg-secondary animate-shimmer" />
        </div>
      </div>
    </div>
  );
};
