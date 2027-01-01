using AntiGraAR.Core.Interfaces;

namespace AntiGraAR.Core
{
    /// <summary>
    /// Pure, zero-allocation trigger processor for Bluetooth HID gun PCBs.
    /// Filters mechanical switch bounce and ignores unpredictable OS key-repeat events.
    /// </summary>
    public sealed class GunTriggerProcessor
    {
        private const double TimeEpsilon = 1e-6;

        private readonly double _debounceSeconds;
        private double _shotIntervalSeconds;
        private int _burstTargetCount;
        private FireMode _fireMode;

        private bool _stablePressed;
        private double _lastStateChangeTime = double.NegativeInfinity;
        private double _nextAllowedShotTime = double.NegativeInfinity;
        private int _burstShotsRemaining;

        public FireMode CurrentFireMode => _fireMode;
        public bool IsTriggerDown => _stablePressed;

        public GunTriggerProcessor(
            double debounceSeconds = 0.025,
            float fireRateRps = 8f,
            FireMode fireMode = FireMode.SemiAuto,
            int burstCount = 3)
        {
            _debounceSeconds = debounceSeconds < 0 ? 0 : debounceSeconds;
            ConfigureFireMode(fireMode, fireRateRps, burstCount);
        }

        public void ConfigureFireMode(FireMode fireMode, float fireRateRps, int burstCount = 3)
        {
            _fireMode = fireMode;
            float clampedRps = fireRateRps < 1f ? 1f : (fireRateRps > 20f ? 20f : fireRateRps);
            _shotIntervalSeconds = 1.0 / clampedRps;
            _burstTargetCount = burstCount < 2 ? 2 : (burstCount > 5 ? 5 : burstCount);
            _burstShotsRemaining = 0;
        }

        /// <summary>
        /// Evaluates raw hardware trigger state at the current monotonic time (seconds).
        /// Returns true on frames where a single shot should fire.
        /// </summary>
        public bool Evaluate(bool rawPressed, double nowSeconds)
        {
            bool justPressed = false;

            if (rawPressed != _stablePressed && (nowSeconds - _lastStateChangeTime + TimeEpsilon) >= _debounceSeconds)
            {
                _stablePressed = rawPressed;
                _lastStateChangeTime = nowSeconds;
                justPressed = _stablePressed;
            }

            bool cooldownReady = (nowSeconds + TimeEpsilon) >= _nextAllowedShotTime;

            switch (_fireMode)
            {
                case FireMode.SemiAuto:
                    if (justPressed && cooldownReady)
                    {
                        _nextAllowedShotTime = nowSeconds + _shotIntervalSeconds;
                        return true;
                    }
                    return false;

                case FireMode.Burst:
                    if (justPressed && _burstShotsRemaining == 0 && cooldownReady)
                    {
                        _burstShotsRemaining = _burstTargetCount;
                    }

                    if (_burstShotsRemaining > 0 && cooldownReady)
                    {
                        _burstShotsRemaining--;
                        _nextAllowedShotTime = nowSeconds + _shotIntervalSeconds;
                        return true;
                    }
                    return false;

                case FireMode.FullAuto:
                    if (_stablePressed && cooldownReady)
                    {
                        _nextAllowedShotTime = nowSeconds + _shotIntervalSeconds;
                        return true;
                    }
                    return false;

                default:
                    return false;
            }
        }

        public void Reset()
        {
            _stablePressed = false;
            _burstShotsRemaining = 0;
            _lastStateChangeTime = double.NegativeInfinity;
            _nextAllowedShotTime = double.NegativeInfinity;
        }
    }
}
