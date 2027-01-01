namespace AntiGraAR.Core.Interfaces
{
    public enum GameModeId
    {
        SwarmDefense = 0,
        AirFruitBlast = 1,
        TargetRange = 2,
        BalloonPop = 3,
        BottleStack = 4,
        MultiplayerLaserTag = 5
    }

    public readonly struct GameModeDescriptor
    {
        public readonly GameModeId Id;
        public readonly string DisplayName;
        public readonly bool RequiresPlaneAnchor;
        public readonly FireMode DefaultFireMode;

        public GameModeDescriptor(
            GameModeId id,
            string displayName,
            bool requiresPlaneAnchor,
            FireMode defaultFireMode)
        {
            Id = id;
            DisplayName = displayName;
            RequiresPlaneAnchor = requiresPlaneAnchor;
            DefaultFireMode = defaultFireMode;
        }
    }

    public readonly struct GameModeResult
    {
        public readonly GameModeId ModeId;
        public readonly int Score;
        public readonly int MaxCombo;
        public readonly float AccuracyPercent;
        public readonly int CriticalHits;

        public GameModeResult(
            GameModeId modeId,
            int score,
            int maxCombo,
            float accuracyPercent,
            int criticalHits)
        {
            ModeId = modeId;
            Score = score;
            MaxCombo = maxCombo;
            AccuracyPercent = accuracyPercent;
            CriticalHits = criticalHits;
        }
    }

    /// <summary>
    /// Plugin contract for every AR Gun mini-game in the hub.
    /// Adding a new game mode requires zero changes to AR adapters or gun hardware code.
    /// </summary>
    public interface IGameMode
    {
        GameModeDescriptor Descriptor { get; }
        bool IsFinished { get; }

        void Enter();
        void Tick(float deltaTime);
        void FixedTick(float fixedDeltaTime);
        void HandleShot(in TriggerShotEvent shot);
        void HandleReload();
        GameModeResult GetResult();
        void Exit();
    }
}
