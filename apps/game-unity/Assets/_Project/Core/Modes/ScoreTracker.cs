namespace AntiGraAR.Core.Modes
{
    /// <summary>
    /// Zero-allocation shared arcade score, combo multiplier, and accuracy tracker.
    /// Reused across Drones/Zombies, Air Fruit Blast, Target Range, and Carnival modes.
    /// </summary>
    public sealed class ScoreTracker
    {
        private readonly float _comboWindowSeconds;
        private float _comboTimer;

        public int Score { get; private set; }
        public int ShotsFired { get; private set; }
        public int Hits { get; private set; }
        public int CriticalHits { get; private set; }
        public int CurrentCombo { get; private set; }
        public int MaxCombo { get; private set; }

        public float AccuracyPercent => ShotsFired == 0 ? 0f : (Hits * 100f) / ShotsFired;

        public int ComboMultiplier => CurrentCombo switch
        {
            >= 12 => 5,
            >= 6 => 3,
            >= 3 => 2,
            _ => 1
        };

        public ScoreTracker(float comboWindowSeconds = 2.5f)
        {
            _comboWindowSeconds = comboWindowSeconds > 0.1f ? comboWindowSeconds : 2.5f;
        }

        public void Reset()
        {
            Score = 0;
            ShotsFired = 0;
            Hits = 0;
            CriticalHits = 0;
            CurrentCombo = 0;
            MaxCombo = 0;
            _comboTimer = 0f;
        }

        public void Tick(float deltaTime)
        {
            if (CurrentCombo == 0)
            {
                return;
            }

            _comboTimer -= deltaTime;
            if (_comboTimer <= 0f)
            {
                CurrentCombo = 0;
                _comboTimer = 0f;
            }
        }

        public void RecordShotFired()
        {
            ShotsFired++;
        }

        public int RecordHit(int basePoints, bool isCritical = false)
        {
            Hits++;
            if (isCritical)
            {
                CriticalHits++;
            }

            CurrentCombo++;
            if (CurrentCombo > MaxCombo)
            {
                MaxCombo = CurrentCombo;
            }

            _comboTimer = _comboWindowSeconds;

            int critMultiplier = isCritical ? 2 : 1;
            int awarded = basePoints * critMultiplier * ComboMultiplier;
            Score += awarded;
            return awarded;
        }

        public void BreakCombo()
        {
            CurrentCombo = 0;
            _comboTimer = 0f;
        }
    }
}
