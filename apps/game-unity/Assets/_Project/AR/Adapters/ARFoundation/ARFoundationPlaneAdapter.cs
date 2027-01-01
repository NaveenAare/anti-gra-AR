using System;
using AntiGraAR.Core;
using AntiGraAR.Core.Interfaces;
using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;

namespace AntiGraAR.AR.Adapters.ARFoundation
{
    /// <summary>
    /// Event-driven plane adapter using AR Foundation 6's trackablesChanged API.
    /// </summary>
    public sealed class ARFoundationPlaneAdapter : MonoBehaviour, IARPlaneProvider
    {
        [SerializeField] private ARPlaneManager _planeManager;

        public int DetectedPlaneCount => _planeManager != null ? _planeManager.trackables.count : 0;

        public bool IsVisualizationEnabled
        {
            get => _isVisualizationEnabled;
            set
            {
                _isVisualizationEnabled = value;
                SetAllPlaneVisuals(value);
            }
        }

        public event Action<int> OnPlaneCountChanged;

        private bool _isVisualizationEnabled = true;

        private void OnEnable()
        {
            if (_planeManager != null)
            {
                _planeManager.trackablesChanged.AddListener(HandleTrackablesChanged);
            }
        }

        private void OnDisable()
        {
            if (_planeManager != null)
            {
                _planeManager.trackablesChanged.RemoveListener(HandleTrackablesChanged);
            }
        }

        public void SetDetectionMode(ARPlaneDetectionMode mode)
        {
            if (_planeManager == null)
            {
                return;
            }

            _planeManager.requestedDetectionMode = mode switch
            {
                ARPlaneDetectionMode.Horizontal => PlaneDetectionMode.Horizontal,
                ARPlaneDetectionMode.Vertical => PlaneDetectionMode.Vertical,
                ARPlaneDetectionMode.Both => PlaneDetectionMode.Horizontal | PlaneDetectionMode.Vertical,
                _ => PlaneDetectionMode.Horizontal
            };
        }

        private void HandleTrackablesChanged(ARTrackablesChangedEventArgs<ARPlane> args)
        {
            if (!_isVisualizationEnabled)
            {
                for (int i = 0; i < args.added.Count; i++)
                {
                    args.added[i].gameObject.SetActive(false);
                }
            }

            OnPlaneCountChanged?.Invoke(DetectedPlaneCount);
        }

        private void SetAllPlaneVisuals(bool visible)
        {
            if (_planeManager == null)
            {
                return;
            }

            foreach (ARPlane plane in _planeManager.trackables)
            {
                plane.gameObject.SetActive(visible);
            }
        }
    }
}
