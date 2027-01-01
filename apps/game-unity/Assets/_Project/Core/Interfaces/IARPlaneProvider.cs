using System;

namespace AntiGraAR.Core.Interfaces
{
    public interface IARPlaneProvider
    {
        int DetectedPlaneCount { get; }
        bool IsVisualizationEnabled { get; set; }

        event Action<int> OnPlaneCountChanged;

        void SetDetectionMode(ARPlaneDetectionMode mode);
    }
}
