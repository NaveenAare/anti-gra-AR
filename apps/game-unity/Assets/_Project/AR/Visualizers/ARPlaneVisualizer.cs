using UnityEngine;
using UnityEngine.XR.ARFoundation;

namespace AntiGraAR.AR.Visualizers
{
    /// <summary>
    /// Renders a responsive, high-contrast grid mesh over detected physical surfaces (floors/tables).
    /// Provides immediate visual feedback that AR camera environment scanning is active.
    /// </summary>
    [RequireComponent(typeof(ARPlane), typeof(MeshRenderer))]
    public sealed class ARPlaneVisualizer : MonoBehaviour
    {
        [SerializeField] private MeshRenderer _meshRenderer;
        [SerializeField] private LineRenderer _boundaryLineRenderer;

        private ARPlane _arPlane;

        private void Awake()
        {
            _arPlane = GetComponent<ARPlane>();
            if (_meshRenderer == null) _meshRenderer = GetComponent<MeshRenderer>();
        }

        private void OnEnable()
        {
            if (_arPlane != null)
            {
                _arPlane.boundaryChanged += HandleBoundaryChanged;
            }
        }

        private void OnDisable()
        {
            if (_arPlane != null)
            {
                _arPlane.boundaryChanged -= HandleBoundaryChanged;
            }
        }

        public void SetVisible(bool visible)
        {
            if (_meshRenderer != null) _meshRenderer.enabled = visible;
            if (_boundaryLineRenderer != null) _boundaryLineRenderer.enabled = visible;
        }

        private void HandleBoundaryChanged(ARPlaneBoundaryChangedEventArgs args)
        {
            if (_boundaryLineRenderer == null || _arPlane == null) return;

            var boundary = _arPlane.boundary;
            if (!boundary.IsCreated || boundary.Length < 3) return;

            _boundaryLineRenderer.positionCount = boundary.Length;
            for (int i = 0; i < boundary.Length; i++)
            {
                Vector2 pt = boundary[i];
                _boundaryLineRenderer.SetPosition(i, new Vector3(pt.x, 0f, pt.y));
            }
            _boundaryLineRenderer.loop = true;
        }
    }
}
