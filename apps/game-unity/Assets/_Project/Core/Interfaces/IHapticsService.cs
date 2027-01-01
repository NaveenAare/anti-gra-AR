namespace AntiGraAR.Core.Interfaces
{
    public enum HapticIntensity
    {
        Light = 0,
        Medium = 1,
        Heavy = 2
    }

    public interface IHapticsService
    {
        void Play(HapticIntensity intensity);
    }
}
