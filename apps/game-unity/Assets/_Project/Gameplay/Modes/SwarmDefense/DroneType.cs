namespace AntiGraAR.Gameplay.Modes.SwarmDefense
{
    public enum DroneType
    {
        Scout = 0,
        Striker = 1,
        Heavy = 2,
        Mini = 3,
        CommandBoss = 4
    }

    public readonly struct DroneConfig
    {
        public readonly int MaxHp;
        public readonly int Points;
        public readonly float BaseSpeed;
        public readonly int ShieldPips;
        public readonly float WeakPointMultiplier;

        public DroneConfig(int maxHp, int points, float baseSpeed, int shieldPips, float weakPointMultiplier = 2.0f)
        {
            MaxHp = maxHp;
            Points = points;
            BaseSpeed = baseSpeed;
            ShieldPips = shieldPips;
            WeakPointMultiplier = weakPointMultiplier;
        }

        public static DroneConfig Get(DroneType type, int wave)
        {
            float speedBoost = 1f + (wave - 1) * 0.08f;
            return type switch
            {
                DroneType.Scout => new DroneConfig(1, 100, 1.4f * speedBoost, 0, 2f),
                DroneType.Striker => new DroneConfig(2, 200, 1.1f * speedBoost, 0, 2f),
                DroneType.Heavy => new DroneConfig(5, 400, 0.75f * speedBoost, 2, 2.5f),
                DroneType.Mini => new DroneConfig(1, 50, 2.0f * speedBoost, 0, 1.5f),
                DroneType.CommandBoss => new DroneConfig(20 + wave * 2, 1500, 0.4f, 0, 3f),
                _ => new DroneConfig(1, 100, 1.0f, 0, 2f)
            };
        }
    }
}
