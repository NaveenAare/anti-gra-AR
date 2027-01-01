using System;
using System.Threading;
using System.Threading.Tasks;
using AntiGraAR.Core.Interfaces;

namespace AntiGraAR.Platform.Web
{
    /// <summary>
    /// Phase 4 stub: implement with WebXR (Android Chrome) or a 3rd-party WebAR SLAM SDK
    /// only after the Web Parity Scorecard in docs/WEB_PARITY_STRATEGY.md is cleared.
    /// </summary>
    public sealed class WebXRSessionAdapterStub : IARSessionProvider
    {
        public ARSupportStatus SupportStatus => ARSupportStatus.Unknown;
        public ARTrackingQuality TrackingQuality => ARTrackingQuality.None;

        public event Action<ARTrackingQuality> OnTrackingQualityChanged
        {
            add { }
            remove { }
        }

        public Task<ARSupportStatus> CheckAvailabilityAsync(CancellationToken cancellationToken)
        {
            return Task.FromResult(ARSupportStatus.Unsupported);
        }

        public void StartSession() { }
        public void PauseSession() { }
        public void ResetSession() { }
    }
}
