using UnityEngine;

namespace AntiGraAR.Gameplay.Modes.SwarmDefense
{
    /// <summary>
    /// Attaches to the drone's glowing core or lens collider.
    /// Hits registered here award critical hit multipliers (2x-3x).
    /// </summary>
    [RequireComponent(typeof(Collider))]
    public sealed class DroneWeakPoint : MonoBehaviour
    {
        [SerializeField] private DroneEntity _parentDrone;
        [SerializeField] private float _damageMultiplier = 2.0f;

        public DroneEntity ParentDrone => _parentDrone;
        public float DamageMultiplier => _damageMultiplier;

        private void Reset()
        {
            _parentDrone = GetComponentInParent<DroneEntity>();
        }
    }
}
