using System.IO;
using AntiGraAR.Core.Interfaces;
using UnityEngine;

namespace AntiGraAR.Platform.Mobile
{
    /// <summary>
    /// Atomic local file storage using Application.persistentDataPath.
    /// Writes to a temp file before replacing to avoid corrupted saves on abrupt app kills.
    /// </summary>
    public sealed class LocalFileSaveStorage : ISaveStorage
    {
        private readonly string _rootPath;

        public LocalFileSaveStorage(string rootPath = null)
        {
            _rootPath = string.IsNullOrEmpty(rootPath) ? Application.persistentDataPath : rootPath;
        }

        public bool TryLoad(string key, out string json)
        {
            string path = GetPath(key);
            if (!File.Exists(path))
            {
                json = null;
                return false;
            }

            json = File.ReadAllText(path);
            return true;
        }

        public void Save(string key, string json)
        {
            string path = GetPath(key);
            string tempPath = path + ".tmp";
            File.WriteAllText(tempPath, json);

            if (File.Exists(path))
            {
                File.Replace(tempPath, path, null);
            }
            else
            {
                File.Move(tempPath, path);
            }
        }

        public void Delete(string key)
        {
            string path = GetPath(key);
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }

        private string GetPath(string key) => Path.Combine(_rootPath, key + ".json");
    }
}
