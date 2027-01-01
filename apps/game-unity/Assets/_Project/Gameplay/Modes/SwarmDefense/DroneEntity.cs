using System;
using UnityEngine;

namespace AntiGraAR.Gameplay.Modes.SwarmDefense
{
    /// <summary>
    /// 3D Drone entity flying toward player's AR camera position in real space.
    /// Implements weak point critical hits, shield absorption, and zero-alloc pooling.
    /// </summary>
    public sealed class DroneEntity : MonoBehaviour
    {
        [Header("Components")]
        [SerializeField] private Transform[] _rotors;
        [SerializeField] private Renderer _chassisRenderer;
        [SerializeField] private Renderer _weakPointRenderer;
        [SerializeField] private Collider _bodyCollider;
        [SerializeField] private DroneWeakPoint _weakPoint;

        [Header("VFX")]
        [SerializeField] private ParticleSystem _explosionVfx;
        [SerializeField] private ParticleSystem _hitVfx;

        public DroneType Type { get; private set; }
        public int CurrentHp { get; private set; }
        public int ShieldPips { get; private set; }
        public int Points { get; private set; }
        public bool IsAlive => CurrentHp > 0;

        public event Action<DroneEntity, bool> OnDied;
        public event Action<DroneEntity> OnPerimeterBreached;

        private float _speed;
        private float _weakMultiplier;
        private Transform _targetCamera;
        private float _phaseOffset;
        private float _flashTimer;
        private MaterialPropertyBlock _propBlock;
        private static readonly int EmissionColorProp = Shader.PropertyToID("_EmissionColor");

        private const float BreachDistanceMeters = 1.1f;

        private void Awake()
        {
            _propBlock = new MaterialPropertyBlock();
            if (_weakPoint == null)
            {
                _weakPoint = GetComponentInChildren<DroneWeakPoint>();
            }
        }

        public void Initialize(DroneType type, int wave, Transform targetCamera, Vector3 spawnPosition)
        {
            Type = type;
            _targetCamera = targetCamera;
            transform.position = spawnPosition;

            DroneConfig config = DroneConfig.Get(type, wave);
            CurrentHp = config.MaxHp;
            ShieldPips = config.ShieldPips;
            Points = config.Points;
            _speed = config.BaseSpeed;
            _weakMultiplier = config.WeakPointMultiplier;
            _phaseOffset = UnityEngine.Random.Range(0f, Mathf.PI * 2f);

            gameObject.SetActive(true);
            LookAtTarget();
        }

        public void Tick(float deltaTime)
        {
            if (!IsAlive) return;

            // Spin rotors
            if (_rotors != null)
            {
                float rotorSpin = 1200f * deltaTime;
                for (int i = 0; i < _rotors.Length; i++)
                {
                    if (_rotors[i] != null)
                    {
                        _rotors[i].Rotate(Vector3.up, (i % 2 == 0 ? 1 : -1) * rotorSpin, Space.Self);
                    }
                }
            }

            // Move toward player camera in physical space
            if (_targetCamera != null)
            {
                Vector3 toTarget = _targetCamera.position - transform.position;
                float distance = toTarget.magnitude;

                if (distance <= BreachDistanceMeters)
                {
                    OnPerimeterBreached?.Invoke(this);
                    Kill(silent: true);
                    return;
                }

                // Add gentle natural hover sway
                _phaseOffset += deltaTime * 2.2f;
                Vector3 sway = transform.right * (Mathf.Sin(_phaseOffset) * 0.4f * deltaTime)
                             + transform.up * (Mathf.Cos(_phaseOffset * 1.3f) * 0.25f * deltaTime);

                Vector3 forwardStep = toTarget.normalized * (_speed * deltaTime);
                transform.position += forwardStep + sway;
                LookAtTarget();
            }

            // Flash cooldown
            if (_flashTimer > 0f)
            {
                _flashTimer -= deltaTime;
                if (_flashTimer <= 0f)
                {
                    ResetFlash();
                }
            }
        }

        public int TakeDamage(int baseDamage, bool isWeakPointHit)
        {
            if (!IsAlive) return 0;

            if (ShieldPips > 0 && !isWeakPointHit)
            {
                ShieldPips--;
                TriggerFlash(Color.magenta);
                _hitVfx?.Play();
                return 0; // Shield absorbed body hit!
            }

            int finalDamage = isWeakPointHit ? Mathf.RoundToInt(baseDamage * _weakMultiplier) : baseDamage;
            CurrentHp -= finalDamage;

            TriggerFlash(isWeakPointHit ? Color.yellow : Color.red);
            _hitVfx?.Play();

            if (CurrentHp <= 0)
            {
                CurrentHp = 0;
                Kill(silent: false, isCrit: isWeakPointHit);
            }

            return finalDamage;
        }

        private void Kill(bool silent, bool isCrit = false)
        {
            if (!silent && _explosionVfx != null)
            {
                _explosionVfx.transform.SetParent(null);
                _explosionVfx.Play();
            }

            gameObject.SetActive(false);
            OnDied?.Invoke(this, isCrit);
        }

        private void LookAtTarget()
        {
            if (_targetCamera == null) return;
            Vector3 lookPos = _targetCamera.position;
            lookPos.y = transform.position.y; // Keep level horizon
            Vector3 dir = lookPos - transform.position;
            if (dir.sqrMagnitude > 0.001f)
            {
                transform.rotation = Quaternion.LookRotation(dir);
            }
        }

        private void TriggerFlash(Color color)
        {
            _flashTimer = 0.08f;
            if (_chassisRenderer != null)
            {
                _chassisRenderer.GetPropertyBlock(_propBlock);
                _propBlock.SetColor(EmissionColorProp, color * 2.5f);
                _chassisRenderer.SetPropertyBlock(_propBlock);
            }
        }

        private void ResetFlash()
        {
            if (_chassisRenderer != null)
            {
                _chassisRenderer.GetPropertyBlock(_propBlock);
                _propBlock.SetColor(EmissionColorProp, Color.black);
                _chassisRenderer.SetPropertyBlock(_propBlock);
            }
        }
    }
}
