namespace AntiGraAR.Core.Interfaces
{
    /// <summary>
    /// Lightweight local/optional telemetry sink matching schemas/telemetry-event.schema.json.
    /// </summary>
    public interface ITelemetryService
    {
        void RecordEvent(string eventName);
        void RecordFrameWarning(float avgFps, float p95FrameTimeMs, long gcAllocBytes);
    }
}
