using AntiGraAR.Core.Interfaces;

namespace AntiGraAR.Platform.Web
{
    /// <summary>
    /// Phase 4 stub: replace with browser localStorage / IndexedDB jslib bridge for Web exports.
    /// </summary>
    public sealed class WebLocalStorageStub : ISaveStorage
    {
        public bool TryLoad(string key, out string json)
        {
            json = null;
            return false;
        }

        public void Save(string key, string json) { }
        public void Delete(string key) { }
    }
}
