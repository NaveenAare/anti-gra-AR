using System;

namespace AntiGraAR.Core
{
    public enum GameState
    {
        Booting = 0,
        CheckingSupport = 1,
        ReadyToScan = 2,
        Scanning = 3,
        Placing = 4,
        Playing = 5,
        Paused = 6,
        Ended = 7,
        Unsupported = 8
    }

    /// <summary>
    /// Deterministic, zero-allocation game state machine enforcing legal AR lifecycle transitions.
    /// </summary>
    public sealed class GameStateMachine
    {
        public GameState Current { get; private set; } = GameState.Booting;

        public event Action<GameState, GameState> OnTransition;

        public bool TryTransition(GameState next)
        {
            if (Current == next || !IsValidTransition(Current, next))
            {
                return false;
            }

            GameState previous = Current;
            Current = next;
            OnTransition?.Invoke(previous, next);
            return true;
        }

        public static bool IsValidTransition(GameState from, GameState to)
        {
            return from switch
            {
                GameState.Booting => to == GameState.CheckingSupport,
                GameState.CheckingSupport => to == GameState.ReadyToScan || to == GameState.Unsupported,
                GameState.ReadyToScan => to == GameState.Scanning,
                GameState.Scanning => to == GameState.Placing || to == GameState.Paused || to == GameState.ReadyToScan,
                GameState.Placing => to == GameState.Playing || to == GameState.Scanning || to == GameState.Paused,
                GameState.Playing => to == GameState.Paused || to == GameState.Scanning || to == GameState.Ended,
                GameState.Paused => to == GameState.Playing || to == GameState.Scanning || to == GameState.ReadyToScan,
                GameState.Ended => to == GameState.ReadyToScan,
                GameState.Unsupported => false,
                _ => false
            };
        }
    }
}
