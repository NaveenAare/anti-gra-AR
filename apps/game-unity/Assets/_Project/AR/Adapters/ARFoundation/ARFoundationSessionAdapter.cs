using System;
using System.Collections;
using System.Threading;
using System.Threading.Tasks;
using AntiGraAR.Core.Interfaces;
using UnityEngine;
using UnityEngine.XR.ARFoundation;

namespace AntiGraAR.AR.Adapters.ARFoundation
{
    /// <summary>
    /// AR Foundation 6 session adapter for iOS (ARKit) and Android (ARCore).
    /// </summary>
    public sealed class ARFoundationSessionAdapter : MonoBehaviour, IARSessionProvider
    {
        [SerializeField] private ARSession _arSession;

        public ARSupportStatus SupportStatus { get; private set; } = ARSupportStatus.Unknown;
        public ARTrackingQuality TrackingQuality { get; private set; } = ARTrackingQuality.None;

        public event Action<ARTrackingQuality> OnTrackingQualityChanged;

        private void OnEnable()
        {
            ARSession.stateChanged += HandleSessionStateChanged;
        }

        private void OnDisable()
        {
            ARSession.stateChanged -= HandleSessionStateChanged;
        }

        public async Task<ARSupportStatus> CheckAvailabilityAsync(CancellationToken cancellationToken)
        {
            SupportStatus = ARSupportStatus.Checking;

            var tcs = new TaskCompletionSource<ARSupportStatus>(TaskCreationOptions.RunContinuationsAsynchronously);
            using CancellationTokenRegistration registration =
                cancellationToken.Register(() => tcs.TrySetCanceled(cancellationToken));

            Coroutine routine = StartCoroutine(RunAvailabilityCheck(tcs));
            try
            {
                SupportStatus = await tcs.Task;
                return SupportStatus;
            }
            catch (OperationCanceledException)
            {
                if (this != null && routine != null)
                {
                    StopCoroutine(routine);
                }

                throw;
            }
        }

        private static IEnumerator RunAvailabilityCheck(TaskCompletionSource<ARSupportStatus> tcs)
        {
            if (ARSession.state == ARSessionState.None || ARSession.state == ARSessionState.CheckingAvailability)
            {
                yield return ARSession.CheckAvailability();
            }

            tcs.TrySetResult(MapSupportStatus(ARSession.state));
        }

        public void StartSession()
        {
            if (_arSession != null)
            {
                _arSession.enabled = true;
            }
        }

        public void PauseSession()
        {
            if (_arSession != null)
            {
                _arSession.enabled = false;
            }
        }

        public void ResetSession()
        {
            if (_arSession != null)
            {
                _arSession.Reset();
            }
        }

        private void HandleSessionStateChanged(ARSessionStateChangedEventArgs args)
        {
            SupportStatus = MapSupportStatus(args.state);

            ARTrackingQuality nextQuality = args.state switch
            {
                ARSessionState.SessionTracking => ARTrackingQuality.Tracking,
                ARSessionState.SessionInitializing => ARTrackingQuality.Limited,
                _ => ARTrackingQuality.None
            };

            if (nextQuality != TrackingQuality)
            {
                TrackingQuality = nextQuality;
                OnTrackingQualityChanged?.Invoke(nextQuality);
            }
        }

        private static ARSupportStatus MapSupportStatus(ARSessionState state)
        {
            return state switch
            {
                ARSessionState.CheckingAvailability => ARSupportStatus.Checking,
                ARSessionState.NeedsInstall => ARSupportStatus.NeedsInstall,
                ARSessionState.Installing => ARSupportStatus.NeedsInstall,
                ARSessionState.Unsupported => ARSupportStatus.Unsupported,
                ARSessionState.Ready => ARSupportStatus.Supported,
                ARSessionState.SessionInitializing => ARSupportStatus.Supported,
                ARSessionState.SessionTracking => ARSupportStatus.Supported,
                _ => ARSupportStatus.Unknown
            };
        }
    }
}
