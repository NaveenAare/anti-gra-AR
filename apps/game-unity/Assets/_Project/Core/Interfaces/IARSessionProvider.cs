using System;
using System.Threading;
using System.Threading.Tasks;

namespace AntiGraAR.Core.Interfaces
{
    public enum ARSupportStatus
    {
        Unknown = 0,
        Checking = 1,
        Supported = 2,
        NeedsInstall = 3,
        Unsupported = 4
    }

    public enum ARTrackingQuality
    {
        None = 0,
        Limited = 1,
        Tracking = 2
    }

    public interface IARSessionProvider
    {
        ARSupportStatus SupportStatus { get; }
        ARTrackingQuality TrackingQuality { get; }

        event Action<ARTrackingQuality> OnTrackingQualityChanged;

        Task<ARSupportStatus> CheckAvailabilityAsync(CancellationToken cancellationToken);
        void StartSession();
        void PauseSession();
        void ResetSession();
    }
}
