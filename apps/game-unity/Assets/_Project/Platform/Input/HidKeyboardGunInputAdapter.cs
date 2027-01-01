using System;
using AntiGraAR.Core.Interfaces;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.Controls;

namespace AntiGraAR.Platform.Input
{
    /// <summary>
    /// Reads raw pressed state from a Bluetooth HID keyboard PCB mounted inside the AR gun
    /// using Unity's New Input System (avoids mobile soft-keyboard popups and OS auto-repeat quirks).
    /// </summary>
    public sealed class HidKeyboardGunInputAdapter : MonoBehaviour, IGunInputProvider
    {
        private Key _triggerKey = Key.M;
        private Key _reloadKey = Key.R;
        private Key _pauseKey = Key.P;
        private Key _nextWeaponKey = Key.N;

        private bool _allowTouchFallback = true;
        private bool _touchTriggerHeld;

        public bool IsGunConnected => Keyboard.current != null;
        public bool IsUsingTouchFallback => !IsGunConnected && _allowTouchFallback;

        public bool IsTriggerHeldRaw
        {
            get
            {
                Keyboard keyboard = Keyboard.current;
                if (keyboard != null && _triggerKey != Key.None)
                {
                    KeyControl keyControl = keyboard[_triggerKey];
                    if (keyControl != null && keyControl.isPressed)
                    {
                        return true;
                    }
                }

                return _allowTouchFallback && _touchTriggerHeld;
            }
        }

        public event Action OnReloadPressed;
        public event Action OnPausePressed;
        public event Action OnNextWeaponPressed;

        public void ApplyProfile(GunProfileConfig profile)
        {
            if (profile == null)
            {
                return;
            }

            profile.ValidateOrThrow();
            _triggerKey = ParseKey(profile.triggerKey, Key.M);
            _reloadKey = ParseKey(profile.reloadKey, Key.None);
            _pauseKey = ParseKey(profile.pauseKey, Key.None);
            _nextWeaponKey = ParseKey(profile.nextWeaponKey, Key.None);
            _allowTouchFallback = profile.allowTouchFallback;
        }

        public void SetTouchTriggerHeld(bool isHeld)
        {
            _touchTriggerHeld = isHeld;
        }

        private void Update()
        {
            Keyboard keyboard = Keyboard.current;
            if (keyboard == null)
            {
                return;
            }

            if (_reloadKey != Key.None && keyboard[_reloadKey].wasPressedThisFrame)
            {
                OnReloadPressed?.Invoke();
            }

            if (_pauseKey != Key.None && keyboard[_pauseKey].wasPressedThisFrame)
            {
                OnPausePressed?.Invoke();
            }

            if (_nextWeaponKey != Key.None && keyboard[_nextWeaponKey].wasPressedThisFrame)
            {
                OnNextWeaponPressed?.Invoke();
            }
        }

        private static Key ParseKey(string rawKeyName, Key fallback)
        {
            if (string.IsNullOrWhiteSpace(rawKeyName))
            {
                return fallback;
            }

            return Enum.TryParse(rawKeyName.Trim(), ignoreCase: true, out Key parsed) ? parsed : fallback;
        }
    }
}
