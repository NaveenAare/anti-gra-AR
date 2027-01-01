using AntiGraAR.Core.Interfaces;
using UnityEngine;

namespace AntiGraAR.Platform.Mobile
{
    /// <summary>
    /// Baseline mobile haptics service. Upgrade to Core Haptics (iOS) / VibrationEffect (Android)
    /// when tuning final game feel.
    /// </summary>
    public sealed class MobileHapticsService : IHapticsService
    {
        public void Play(HapticIntensity intensity)
        {
#if UNITY_IOS || UNITY_ANDROID
            if (intensity == HapticIntensity.Heavy || intensity == HapticIntensity.Medium)
            {
                Handheld.Vibrate();
            }
#endif
        }
    }
}
