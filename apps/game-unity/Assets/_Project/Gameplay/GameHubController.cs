using System;
using System.Collections.Generic;
using AntiGraAR.Core;
using AntiGraAR.Core.Interfaces;
using UnityEngine;

namespace AntiGraAR.Gameplay
{
    /// <summary>
    /// Orchestrates pluggable AR Gun mini-games on top of the shared AR session,
    /// bore-sight calibrated aim ray, and debounced HID gun trigger processor.
    /// </summary>
    public sealed class GameHubController : MonoBehaviour
    {
        [SerializeField] private MonoBehaviour _gunInputBehaviour;

        private readonly List<IGameMode> _registeredModes = new List<IGameMode>(8);
        private GunProfileConfig _gunProfile = new GunProfileConfig();
        private GunTriggerProcessor _triggerProcessor;
        private IGunInputProvider _gunInput;
        private IGameMode _activeMode;

        public IGameMode ActiveMode => _activeMode;
        public GunProfileConfig GunProfile => _gunProfile;

        public event Action<TriggerShotEvent> OnShotFired;
        public event Action<GameModeResult> OnModeCompleted;

        private void Awake()
        {
            _gunInput = _gunInputBehaviour as IGunInputProvider;
            _gunProfile.ValidateOrThrow();
            _triggerProcessor = new GunTriggerProcessor(
                _gunProfile.debounceMs / 1000.0,
                _gunProfile.fireRateRps,
                _gunProfile.defaultFireMode,
                _gunProfile.burstCount);

            if (_gunInput != null)
            {
                _gunInput.ApplyProfile(_gunProfile);
                _gunInput.OnReloadPressed += HandleReloadPressed;
            }
        }

        private void OnDestroy()
        {
            if (_gunInput != null)
            {
                _gunInput.OnReloadPressed -= HandleReloadPressed;
            }

            _activeMode?.Exit();
            _activeMode = null;
        }

        public void RegisterMode(IGameMode mode)
        {
            if (mode != null && !_registeredModes.Contains(mode))
            {
                _registeredModes.Add(mode);
            }
        }

        public bool SwitchToMode(GameModeId modeId)
        {
            IGameMode next = null;
            for (int i = 0; i < _registeredModes.Count; i++)
            {
                if (_registeredModes[i].Descriptor.Id == modeId)
                {
                    next = _registeredModes[i];
                    break;
                }
            }

            if (next == null)
            {
                return false;
            }

            _activeMode?.Exit();
            _triggerProcessor.Reset();
            _triggerProcessor.ConfigureFireMode(
                next.Descriptor.DefaultFireMode,
                _gunProfile.fireRateRps,
                _gunProfile.burstCount);

            _activeMode = next;
            _activeMode.Enter();
            return true;
        }

        public void ApplyGunProfile(GunProfileConfig profile)
        {
            if (profile == null)
            {
                return;
            }

            profile.ValidateOrThrow();
            _gunProfile = profile;
            _triggerProcessor = new GunTriggerProcessor(
                profile.debounceMs / 1000.0,
                profile.fireRateRps,
                _activeMode != null ? _activeMode.Descriptor.DefaultFireMode : profile.defaultFireMode,
                profile.burstCount);

            _gunInput?.ApplyProfile(profile);
        }

        private void Update()
        {
            if (_activeMode == null || _gunInput == null)
            {
                return;
            }

            double now = Time.unscaledTimeAsDouble;
            if (_triggerProcessor.Evaluate(_gunInput.IsTriggerHeldRaw, now))
            {
                var shot = new TriggerShotEvent(
                    _gunProfile.GetAimViewportPoint(),
                    now,
                    _gunInput.IsUsingTouchFallback);

                OnShotFired?.Invoke(shot);
                _activeMode.HandleShot(in shot);
            }

            _activeMode.Tick(Time.deltaTime);

            if (_activeMode.IsFinished)
            {
                GameModeResult result = _activeMode.GetResult();
                _activeMode.Exit();
                _activeMode = null;
                OnModeCompleted?.Invoke(result);
            }
        }

        private void FixedUpdate()
        {
            _activeMode?.FixedTick(Time.fixedDeltaTime);
        }

        private void HandleReloadPressed()
        {
            _activeMode?.HandleReload();
        }
    }
}
