using System;
using UnityEngine;

namespace AntiGraAR.Core.Interfaces
{
    public enum FireMode
    {
        SemiAuto = 0,
        Burst = 1,
        FullAuto = 2
    }

    public readonly struct TriggerShotEvent
    {
        public readonly Vector2 AimViewportPoint;
        public readonly double TimestampSeconds;
        public readonly bool FromTouchFallback;

        public TriggerShotEvent(Vector2 aimViewportPoint, double timestampSeconds, bool fromTouchFallback)
        {
            AimViewportPoint = aimViewportPoint;
            TimestampSeconds = timestampSeconds;
            FromTouchFallback = fromTouchFallback;
        }
    }

    /// <summary>
    /// Persisted hardware gun settings aligned with schemas/gun-profile.schema.json.
    /// </summary>
    [Serializable]
    public sealed class GunProfileConfig
    {
        public int schemaVersion = 1;
        public string profileName = "Default HID Gun";
        public string triggerKey = "m";
        public string reloadKey = "r";
        public string pauseKey = "p";
        public string nextWeaponKey = "n";
        public int debounceMs = 25;
        public FireMode defaultFireMode = FireMode.SemiAuto;
        public float fireRateRps = 8f;
        public int burstCount = 3;
        public float boreSightOffsetX = 0f;
        public float boreSightOffsetY = 0f;
        public bool allowTouchFallback = true;

        public Vector2 GetAimViewportPoint()
        {
            float x = Mathf.Clamp(0.5f + boreSightOffsetX, 0.35f, 0.65f);
            float y = Mathf.Clamp(0.5f + boreSightOffsetY, 0.35f, 0.65f);
            return new Vector2(x, y);
        }

        public void ValidateOrThrow()
        {
            if (schemaVersion != 1)
                throw new InvalidOperationException($"Unsupported gun profile schemaVersion: {schemaVersion}");
            if (string.IsNullOrWhiteSpace(triggerKey))
                throw new ArgumentException("triggerKey cannot be empty.", nameof(triggerKey));
            if (debounceMs < 0 || debounceMs > 120)
                throw new ArgumentOutOfRangeException(nameof(debounceMs), "Must be between 0 and 120 ms.");
            if (fireRateRps < 1f || fireRateRps > 20f)
                throw new ArgumentOutOfRangeException(nameof(fireRateRps), "Must be between 1 and 20 RPS.");
            if (burstCount < 2 || burstCount > 5)
                throw new ArgumentOutOfRangeException(nameof(burstCount), "Must be between 2 and 5.");
            if (boreSightOffsetX < -0.15f || boreSightOffsetX > 0.15f)
                throw new ArgumentOutOfRangeException(nameof(boreSightOffsetX), "Must be within [-0.15, 0.15].");
            if (boreSightOffsetY < -0.15f || boreSightOffsetY > 0.15f)
                throw new ArgumentOutOfRangeException(nameof(boreSightOffsetY), "Must be within [-0.15, 0.15].");
        }
    }

    /// <summary>
    /// Raw hardware input source (Bluetooth HID keyboard PCB or touch fallback).
    /// Implementations expose raw pressed state without relying on OS keyboard repeat.
    /// </summary>
    public interface IGunInputProvider
    {
        bool IsGunConnected { get; }
        bool IsTriggerHeldRaw { get; }
        bool IsUsingTouchFallback { get; }

        event Action OnReloadPressed;
        event Action OnPausePressed;
        event Action OnNextWeaponPressed;

        void ApplyProfile(GunProfileConfig profile);
        void SetTouchTriggerHeld(bool isHeld);
    }
}
