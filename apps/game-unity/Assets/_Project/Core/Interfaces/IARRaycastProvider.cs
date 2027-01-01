using UnityEngine;

namespace AntiGraAR.Core.Interfaces
{
    public readonly struct ARHitResult
    {
        public readonly Pose Pose;
        public readonly float DistanceMeters;
        public readonly bool IsWithinPlanePolygon;

        public ARHitResult(Pose pose, float distanceMeters, bool isWithinPlanePolygon)
        {
            Pose = pose;
            DistanceMeters = distanceMeters;
            IsWithinPlanePolygon = isWithinPlanePolygon;
        }
    }

    /// <summary>
    /// Zero-allocation raycast port. Adapters must reuse internal hit buffers.
    /// </summary>
    public interface IARRaycastProvider
    {
        bool TryRaycastScreenPoint(Vector2 screenPosition, out ARHitResult hit);
    }
}
