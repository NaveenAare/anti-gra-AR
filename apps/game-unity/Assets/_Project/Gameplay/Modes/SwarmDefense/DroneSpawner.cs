using System;
using System.Collections.Generic;
using AntiGraAR.Core;
using UnityEngine;

namespace AntiGraAR.Gameplay.Modes.SwarmDefense
{
    /// <summary>
    /// Spawns 360° spatial waves of drones in physical meters around the AR player.
    /// Uses pre-warmed object pools to guarantee zero runtime GC allocations.
    /// </summary>
    public sealed class DroneSpawner : MonoBehaviour
    {
        [Header("Configuration")]
        [SerializeField] private DroneEntity _dronePrefab;
        [SerializeField] private int _poolCapacity = 24;
        [SerializeField] private float _minSpawnRadius = 3.5f;
        [SerializeField] private float _maxSpawnRadius = 6.0f;
        [SerializeField] private float _minSpawnHeight = -0.3f;
        [SerializeField] private float _maxSpawnHeight = 1.2f;

        public int CurrentWave { get; private set; } = 1;
        public int AliveDroneCount => _activeDrones.Count;

        public event Action<int> OnWaveStarted;
        public event Action<int> OnWaveCleared;
        public event Action<DroneEntity, bool> OnDroneKilled;
        public event Action<DroneEntity> OnPerimeterBreached;

        private FixedPool<DroneEntity> _pool;
        private readonly List<DroneEntity> _activeDrones = new List<DroneEntity>(24);
        private readonly Queue<DroneType> _spawnQueue = new Queue<DroneType>(32);
        private Transform _cameraTransform;
        private float _spawnIntervalTimer;
        private float _spawnDelay = 1.2f;
        private bool _isSpawningActive;

        public void Initialize(Transform cameraTransform)
        {
            _cameraTransform = cameraTransform;
            _pool = new FixedPool<DroneEntity>(_poolCapacity, CreateDroneInstance, ResetDroneInstance);
        }

        public void StartWave(int waveNumber)
        {
            CurrentWave = waveNumber;
            _spawnQueue.Clear();
            _isSpawningActive = true;

            if (waveNumber % 5 == 0)
            {
                // Boss wave
                _spawnQueue.Enqueue(DroneType.CommandBoss);
                for (int i = 0; i < 4; i++) _spawnQueue.Enqueue(DroneType.Mini);
            }
            else
            {
                int totalDrones = 4 + waveNumber * 2;
                for (int i = 0; i < totalDrones; i++)
                {
                    float r = UnityEngine.Random.value;
                    DroneType type = DroneType.Scout;
                    if (waveNumber >= 3 && r > 0.75f) type = DroneType.Heavy;
                    else if (waveNumber >= 2 && r > 0.45f) type = DroneType.Striker;
                    else if (waveNumber >= 2 && r < 0.2f) type = DroneType.Mini;
                    _spawnQueue.Enqueue(type);
                }
            }

            _spawnDelay = Mathf.Max(0.5f, 1.3f - waveNumber * 0.08f);
            _spawnIntervalTimer = 0.5f;
            OnWaveStarted?.Invoke(CurrentWave);
        }

        public void Tick(float deltaTime)
        {
            // Spawn queue
            if (_isSpawningActive && _spawnQueue.Count > 0)
            {
                _spawnIntervalTimer -= deltaTime;
                if (_spawnIntervalTimer <= 0f)
                {
                    DroneType next = _spawnQueue.Dequeue();
                    SpawnDrone(next);
                    _spawnIntervalTimer = _spawnDelay;
                }
            }

            // Tick active drones
            for (int i = _activeDrones.Count - 1; i >= 0; i--)
            {
                _activeDrones[i].Tick(deltaTime);
            }

            // Wave clear check
            if (_isSpawningActive && _spawnQueue.Count == 0 && _activeDrones.Count == 0)
            {
                _isSpawningActive = false;
                OnWaveCleared?.Invoke(CurrentWave);
            }
        }

        private void SpawnDrone(DroneType type)
        {
            if (!_pool.TryRent(out DroneEntity drone))
            {
                return; // Pool exhausted (capped by maxActiveEntities)
            }

            Vector3 spawnPos = Calculate3DSpawnPosition();
            drone.Initialize(type, CurrentWave, _cameraTransform, spawnPos);
            drone.OnDied += HandleDroneDied;
            drone.OnPerimeterBreached += HandleDroneBreached;
            _activeDrones.Add(drone);
        }

        private Vector3 Calculate3DSpawnPosition()
        {
            Vector3 center = _cameraTransform != null ? _cameraTransform.position : Vector3.zero;

            // 360-degree spatial distribution in physical room space
            float angleRad = UnityEngine.Random.Range(0f, Mathf.PI * 2f);
            float radius = UnityEngine.Random.Range(_minSpawnRadius, _maxSpawnRadius);
            float height = UnityEngine.Random.Range(_minSpawnHeight, _maxSpawnHeight);

            return center + new Vector3(
                Mathf.Cos(angleRad) * radius,
                height,
                Mathf.Sin(angleRad) * radius
            );
        }

        private void HandleDroneDied(DroneEntity drone, bool isCrit)
        {
            drone.OnDied -= HandleDroneDied;
            drone.OnPerimeterBreached -= HandleDroneBreached;
            _activeDrones.Remove(drone);
            _pool.TryReturn(drone);
            OnDroneKilled?.Invoke(drone, isCrit);
        }

        private void HandleDroneBreached(DroneEntity drone)
        {
            drone.OnDied -= HandleDroneDied;
            drone.OnPerimeterBreached -= HandleDroneBreached;
            _activeDrones.Remove(drone);
            _pool.TryReturn(drone);
            OnPerimeterBreached?.Invoke(drone);
        }

        private DroneEntity CreateDroneInstance()
        {
            DroneEntity instance = Instantiate(_dronePrefab, transform);
            instance.gameObject.SetActive(false);
            return instance;
        }

        private void ResetDroneInstance(DroneEntity instance)
        {
            instance.gameObject.SetActive(false);
        }

        public void ClearAll()
        {
            _spawnQueue.Clear();
            _isSpawningActive = false;
            for (int i = _activeDrones.Count - 1; i >= 0; i--)
            {
                DroneEntity d = _activeDrones[i];
                d.OnDied -= HandleDroneDied;
                d.OnPerimeterBreached -= HandleDroneBreached;
                _pool.TryReturn(d);
            }
            _activeDrones.Clear();
        }
    }
}
