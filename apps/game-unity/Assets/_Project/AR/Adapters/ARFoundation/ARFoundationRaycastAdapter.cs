using System.Collections.Generic;
using AntiGraAR.Core.Interfaces;
using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;

namespace AntiGraAR.AR.Adapters.ARFoundation
{
    /// <summary>
    /// Zero-allocation raycast adapter reusing a preallocated ARRaycastHit buffer.
    /// </summary>
    public sealed class ARFoundationRaycastAdapter : MonoBehaviour, IARRaycastProvider
    {
        [SerializeField] private ARRaycastManager _raycastManager;

        private readonly List<ARRaycastHit> _hitBuffer = new List<ARRaycastHit>(8);

        public bool TryRaycastScreenPoint(Vector2 screenPosition, out ARHitResult hit)
        {
            if (_raycastManager == null)
            {
                hit = default;
                return false;
            }

            _hitBuffer.Clear();
            bool hasHit = _raycastManager.Raycast(
                screenPosition,
                _hitBuffer,
                TrackableType.PlaneWithinPolygon | TrackableType.PlaneEstimated);

            if (!hasHit || _hitBuffer.Count == 0)
            {
                hit = default;
                return false;
            }

            ARRaycastHit nearest = _hitBuffer[0];
            bool withinPolygon = (nearest.hitType & TrackableType.PlaneWithinPolygon) != 0;
            hit = new ARHitResult(nearest.pose, nearest.distance, withinPolygon);
            return true;
        }
    }
}
