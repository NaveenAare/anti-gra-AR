using System;

namespace AntiGraAR.Core
{
    /// <summary>
    /// Preallocated, zero-allocation LIFO pool for hot AR gameplay loops.
    /// Avoids GC spikes caused by repeated instantiation/destruction on mobile devices.
    /// </summary>
    public sealed class FixedPool<T> where T : class
    {
        private readonly T[] _items;
        private readonly Action<T> _onReset;
        private int _count;

        public int Capacity => _items.Length;
        public int Available => _count;

        public FixedPool(int capacity, Func<T> factory, Action<T> onReset = null)
        {
            if (capacity <= 0)
                throw new ArgumentOutOfRangeException(nameof(capacity), "Pool capacity must be positive.");
            if (factory == null)
                throw new ArgumentNullException(nameof(factory));

            _items = new T[capacity];
            _onReset = onReset;

            for (int i = 0; i < capacity; i++)
            {
                _items[i] = factory();
            }

            _count = capacity;
        }

        public bool TryRent(out T item)
        {
            if (_count == 0)
            {
                item = null;
                return false;
            }

            _count--;
            item = _items[_count];
            _items[_count] = null;
            return true;
        }

        public bool TryReturn(T item)
        {
            if (item == null || _count >= _items.Length)
            {
                return false;
            }

            _onReset?.Invoke(item);
            _items[_count] = item;
            _count++;
            return true;
        }
    }
}
