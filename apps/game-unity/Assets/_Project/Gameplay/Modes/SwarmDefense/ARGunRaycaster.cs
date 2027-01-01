using System;
using AntiGraAR.Core.Interfaces;
using UnityEngine;

namespace AntiGraAR.Gameplay.Modes.SwarmDefense
{
    /// <summary>
    /// Hitscan weapon raycaster locked to the physical gun's bore-sight sightline.
    /// Fires on hardware trigger events with zero-frame latency, laser tracers, and 3D hit feedback.
    /// </summary>
    public sealed class ARGunRaycaster : MonoBehaviour
    {
        [Header("Gun Setup")]
        [SerializeField] private Camera _arCamera;
        [SerializeField] private Transform _muzzleTransform;
        [SerializeField] private LayerMask _hitMask = ~0;
        [SerializeField] private float _maxRangeMeters = 30f;
        [SerializeField] private int _baseDamage = 1;

        [Header("Feedback")]
        [SerializeField] private LineRenderer _tracerPrefab;
        [SerializeField] private AudioSource _shotAudioSource;
        [SerializeField] private AudioClip _shotSfx;
        [SerializeField] private AudioClip _critHitSfx;
        [SerializeField] private AudioClip _shieldHitSfx;
        [SerializeField] private ParticleSystem _muzzleFlashVfx;

        public event Action<bool, RaycastHit> OnHitRegistered;

        public void Fire(in TriggerShotEvent shot)
        {
            if (_arCamera == null)
            {
                _arCamera = Camera.main;
                if (_arCamera == null) return;
            }

            // Muzzle flash & sound
            _muzzleFlashVfx?.Play();
            PlaySound(_shotSfx, pitchJitter: 0.05f);

            // Calculate ray from camera viewport (includes bore-sight calibration offset)
            Ray ray = _arCamera.ViewportPointToRay(new Vector3(shot.AimViewportPoint.x, shot.AimViewportPoint.y, 0f));
            Vector3 hitPoint = ray.origin + ray.direction * _maxRangeMeters;
            bool hitEnemy = false;

            if (Physics.Raycast(ray, out RaycastHit hit, _maxRangeMeters, _hitMask))
            {
                hitPoint = hit.point;
                hitEnemy = ProcessHit(hit);
                OnHitRegistered?.Invoke(hitEnemy, hit);
            }

            SpawnTracer(ray.origin, hitPoint);
        }

        private bool ProcessHit(RaycastHit hit)
        {
            // Check for weak-point first (critical hit)
            DroneWeakPoint weakPoint = hit.collider.GetComponent<DroneWeakPoint>();
            if (weakPoint != null && weakPoint.ParentDrone != null)
            {
                int dmg = weakPoint.ParentDrone.TakeDamage(_baseDamage, isWeakPointHit: true);
                PlaySound(_critHitSfx, pitchJitter: 0.08f);
                return true;
            }

            // Check for drone main body
            DroneEntity drone = hit.collider.GetComponentInParent<DroneEntity>();
            if (drone != null)
            {
                int dmg = drone.TakeDamage(_baseDamage, isWeakPointHit: false);
                PlaySound(dmg == 0 ? _shieldHitSfx : _shotSfx, pitchJitter: 0.04f);
                return true;
            }

            return false;
        }

        private void SpawnTracer(Vector3 origin, Vector3 destination)
        {
            if (_tracerPrefab == null) return;

            Vector3 startPos = _muzzleTransform != null ? _muzzleTransform.position : origin;
            LineRenderer tracer = Instantiate(_tracerPrefab, startPos, Quaternion.identity);
            tracer.SetPosition(0, startPos);
            tracer.SetPosition(1, destination);
            Destroy(tracer.gameObject, 0.08f);
        }

        private void PlaySound(AudioClip clip, float pitchJitter = 0f)
        {
            if (_shotAudioSource == null || clip == null) return;
            _shotAudioSource.pitch = 1.0f + UnityEngine.Random.Range(-pitchJitter, pitchJitter);
            _shotAudioSource.PlayOneShot(clip);
        }
    }
}
