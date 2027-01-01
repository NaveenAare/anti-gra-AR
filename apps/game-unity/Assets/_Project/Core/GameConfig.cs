using System;

namespace AntiGraAR.Core
{
    public enum ARPlaneDetectionMode
    {
        Horizontal = 0,
        Vertical = 1,
        Both = 2
    }

    /// <summary>
    /// Runtime configuration contract aligned with schemas/game-config.schema.json.
    /// </summary>
    [Serializable]
    public sealed class GameConfig
    {
        public int schemaVersion = 1;
        public int targetFrameRate = 60;
        public float fixedTimestepSeconds = 1f / 60f;
        public int maxActiveEntities = 32;
        public float roundDurationSeconds = 90f;
        public ARPlaneDetectionMode planeDetectionMode = ARPlaneDetectionMode.Horizontal;
        public bool enableEnvironmentDepth = true;
        public float dynamicResolutionScaleMin = 0.75f;

        public void ValidateOrThrow()
        {
            if (schemaVersion != 1)
                throw new InvalidOperationException($"Unsupported config schemaVersion: {schemaVersion}");
            if (targetFrameRate != 30 && targetFrameRate != 60)
                throw new ArgumentOutOfRangeException(nameof(targetFrameRate), "Must be 30 or 60.");
            if (fixedTimestepSeconds < 0.008f || fixedTimestepSeconds > 0.0334f)
                throw new ArgumentOutOfRangeException(nameof(fixedTimestepSeconds), "Must be between 8ms and 33.4ms.");
            if (maxActiveEntities < 1 || maxActiveEntities > 256)
                throw new ArgumentOutOfRangeException(nameof(maxActiveEntities), "Must be between 1 and 256.");
            if (roundDurationSeconds < 10f || roundDurationSeconds > 900f)
                throw new ArgumentOutOfRangeException(nameof(roundDurationSeconds), "Must be between 10 and 900 seconds.");
            if (dynamicResolutionScaleMin < 0.5f || dynamicResolutionScaleMin > 1.0f)
                throw new ArgumentOutOfRangeException(nameof(dynamicResolutionScaleMin), "Must be between 0.5 and 1.0.");
        }
    }
}
