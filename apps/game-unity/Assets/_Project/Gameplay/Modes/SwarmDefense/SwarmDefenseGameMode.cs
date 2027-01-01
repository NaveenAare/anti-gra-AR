using AntiGraAR.Core.Interfaces;
using AntiGraAR.Core.Modes;
using UnityEngine;

namespace AntiGraAR.Gameplay.Modes.SwarmDefense
{
    /// <summary>
    /// Swarm Defense game mode implementation complying with IGameMode plugin contract.
    /// Manages wave escalation, player shield pips, score combos, and end-of-round results.
    /// </summary>
    public sealed class SwarmDefenseGameMode : MonoBehaviour, IGameMode
    {
        [Header("References")]
        [SerializeField] private DroneSpawner _spawner;
        [SerializeField] private ARGunRaycaster _raycaster;
        [SerializeField] private Camera _arCamera;

        [Header("Rules")]
        [SerializeField] private int _startingShields = 4;
        [SerializeField] private float _comboWindowSeconds = 2.5f;

        public GameModeDescriptor Descriptor => new GameModeDescriptor(
            GameModeId.SwarmDefense,
            "Swarm Defense",
            requiresPlaneAnchor: false,
            defaultFireMode: FireMode.SemiAuto
        );

        public bool IsFinished { get; private set; }
        public int ShieldsRemaining { get; private set; }

        private ScoreTracker _scoreTracker;

        private void Awake()
        {
            _scoreTracker = new ScoreTracker(_comboWindowSeconds);
        }

        public void Enter()
        {
            if (_arCamera == null) _arCamera = Camera.main;
            ShieldsRemaining = _startingShields;
            IsFinished = false;
            _scoreTracker.Reset();

            if (_spawner != null)
            {
                _spawner.Initialize(_arCamera != null ? _arCamera.transform : transform);
                _spawner.OnDroneKilled += HandleDroneKilled;
                _spawner.OnPerimeterBreached += HandlePerimeterBreached;
                _spawner.OnWaveCleared += HandleWaveCleared;
                _spawner.StartWave(1);
            }
        }

        public void Tick(float deltaTime)
        {
            if (IsFinished) return;

            _scoreTracker.Tick(deltaTime);
            _spawner?.Tick(deltaTime);
        }

        public void FixedTick(float fixedDeltaTime)
        {
            // Pure physics/fixed updates
        }

        public void HandleShot(in TriggerShotEvent shot)
        {
            if (IsFinished) return;

            _scoreTracker.RecordShotFired();
            _raycaster?.Fire(in shot);
        }

        public void HandleReload()
        {
            // Reload action if weapon magazine is enabled
        }

        public GameModeResult GetResult()
        {
            return new GameModeResult(
                GameModeId.SwarmDefense,
                _scoreTracker.Score,
                _scoreTracker.MaxCombo,
                _scoreTracker.AccuracyPercent,
                _scoreTracker.CriticalHits
            );
        }

        public void Exit()
        {
            if (_spawner != null)
            {
                _spawner.OnDroneKilled -= HandleDroneKilled;
                _spawner.OnPerimeterBreached -= HandlePerimeterBreached;
                _spawner.OnWaveCleared -= HandleWaveCleared;
                _spawner.ClearAll();
            }
            IsFinished = true;
        }

        private void HandleDroneKilled(DroneEntity drone, bool isCrit)
        {
            _scoreTracker.RecordHit(drone.Points, isCritical: isCrit);
        }

        private void HandlePerimeterBreached(DroneEntity drone)
        {
            ShieldsRemaining--;
            _scoreTracker.BreakCombo();

            if (ShieldsRemaining <= 0)
            {
                ShieldsRemaining = 0;
                IsFinished = true;
            }
        }

        private void HandleWaveCleared(int clearedWave)
        {
            // Heal 1 shield pip on clearing boss wave (every 5th wave)
            if (clearedWave % 5 == 0)
            {
                ShieldsRemaining = Mathf.Min(_startingShields + 1, ShieldsRemaining + 1);
            }

            // Start next escalating wave
            _spawner?.StartWave(clearedWave + 1);
        }
    }
}
