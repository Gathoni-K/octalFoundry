import { Navigate } from 'react-router-dom';

/**
 * Backward-compatibility wrapper for legacy /learning and /learning-path routes.
 * Core roadmap logic has been refactored into:
 * - /applications: ExploreApplications.tsx
 * - /roadmaps: MyRoadmaps.tsx
 */
export default function LearningPath() {
  return <Navigate to="/roadmaps" replace />;
}
