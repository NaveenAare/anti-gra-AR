namespace AntiGraAR.Core.Interfaces
{
    public interface ISaveStorage
    {
        bool TryLoad(string key, out string json);
        void Save(string key, string json);
        void Delete(string key);
    }
}
