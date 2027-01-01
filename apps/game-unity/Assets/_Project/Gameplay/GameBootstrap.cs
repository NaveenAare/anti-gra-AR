using System;
using System.Threading;
using AntiGraAR.Core;
using AntiGraAR.Core.Interfaces;
using UnityEngine;

namespace AntiGraAR.Gameplay
{
    /// <summary>
    /// Single composition root for the application.
    /// Applies performance budgets upfront and binds concrete AR/platform adapters to Core ports.
    /// </summary>
    public sealed class GameBootstrap : MonoBehaviour
    {
        [SerializeField] private MonoBehaviour _sessionProviderBehaviour;
        [SerializeField] private MonoBehaviour _raycastProviderBehaviour;
        [SerializeField] private MonoBehaviour _planeProviderBehaviour;

        private readonly GameConfig _config = new GameConfig();
        private readonly GameStateMachine _stateMachine = new GameStateMachine();
        private CancellationTokenSource _lifetimeCts;

        private IARSessionProvider _sessionProvider;
        private IARRaycastProvider _raycastProvider;
        private IARPlaneProvider _planeProvider;

        public GameStateMachine StateMachine => _stateMachine;
        public GameConfig Config => _config;
        public IARRaycastProvider RaycastProvider => _raycastProvider;

        private void Awake()
        {
            _config.ValidateOrThrow();
            ApplyPerformanceBaseline();

            _sessionProvider = _sessionProviderBehaviour as IARSessionProvider;
            _raycastProvider = _raycastProviderBehaviour as IARRaycastProvider;
            _planeProvider = _planeProviderBehaviour as IARPlaneProvider;

            if (_planeProvider != null)
            {
                _planeProvider.SetDetectionMode(_config.planeDetectionMode);
            }

            _lifetimeCts = new CancellationTokenSource();
        }

        private async void Start()
        {
            _stateMachine.TryTransition(GameState.CheckingSupport);

            if (_sessionProvider == null)
            {
                Debug.LogError("GameBootstrap requires an IARSessionProvider implementation.");
                _stateMachine.TryTransition(GameState.Unsupported);
                return;
            }

            ARSupportStatus status;
            try
            {
                status = await _sessionProvider.CheckAvailabilityAsync(_lifetimeCts.Token);
            }
            catch (OperationCanceledException)
            {
                return;
            }

            if (_lifetimeCts == null || _lifetimeCts.IsCancellationRequested)
            {
                return;
            }

            if (status == ARSupportStatus.Supported)
            {
                _sessionProvider.StartSession();
                _stateMachine.TryTransition(GameState.ReadyToScan);
                _stateMachine.TryTransition(GameState.Scanning);
            }
            else
            {
                _stateMachine.TryTransition(GameState.Unsupported);
            }
        }

        private void OnApplicationPause(bool paused)
        {
            if (paused)
            {
                Screen.sleepTimeout = SleepTimeout.SystemSetting;
                _stateMachine.TryTransition(GameState.Paused);
                _sessionProvider?.PauseSession();
            }
            else if (_stateMachine.Current == GameState.Paused)
            {
                Screen.sleepTimeout = SleepTimeout.NeverSleep;
                _sessionProvider?.StartSession();
                _stateMachine.TryTransition(GameState.Scanning);
            }
        }

        private void OnDestroy()
        {
            Screen.sleepTimeout = SleepTimeout.SystemSetting;
            if (_lifetimeCts != null)
            {
                _lifetimeCts.Cancel();
                _lifetimeCts.Dispose();
                _lifetimeCts = null;
            }
        }

        private void ApplyPerformanceBaseline()
        {
            QualitySettings.vSyncCount = 0;
            Application.targetFrameRate = _config.targetFrameRate;
            Time.fixedDeltaTime = _config.fixedTimestepSeconds;
            Time.maximumDeltaTime = 0.05f;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
        }
    }
}
