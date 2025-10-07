import { memo } from 'react';

const Loading = memo(({ size = 'h-12 w-12', color = 'border-blue-600' }) => (
  <div className="flex items-center justify-center min-h-screen bg-gray-100">
    <div className="flex flex-col items-center space-y-3">
      <div className={`animate-spin rounded-full ${size} border-b-2 ${color}`}></div>
      <p className="text-gray-600 text-sm font-medium">Loading...</p>
    </div>
  </div>
));

Loading.displayName = 'Loading';

export default Loading;
