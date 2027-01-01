using System.Threading;
using System.Threading.Tasks;
using UnityEngine;

namespace AntiGraAR.Core.Interfaces
{
    /// <summary>
    /// Attaches gameplay roots to a real-world anchor so tracking drift corrections
    /// move the entire arena smoothly in local space.
    /// </summary>
    public interface IAnchorProvider
    {
        bool HasActiveAnchor { get; }
        Transform ActiveAnchorTransform { get; }

        Task<bool> TryCreateOrReplaceAnchorAsync(Pose worldPose, CancellationToken cancellationToken);
        void ClearActiveAnchor();
    }
}
