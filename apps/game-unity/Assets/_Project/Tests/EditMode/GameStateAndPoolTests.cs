using System;
using AntiGraAR.Core;
using NUnit.Framework;

namespace AntiGraAR.Tests.EditMode
{
    public sealed class GameStateAndPoolTests
    {
        [Test]
        public void StateMachine_AllowsValidHappyPathTransitions()
        {
            var machine = new GameStateMachine();
            Assert.AreEqual(GameState.Booting, machine.Current);
            Assert.IsTrue(machine.TryTransition(GameState.CheckingSupport));
            Assert.IsTrue(machine.TryTransition(GameState.ReadyToScan));
            Assert.IsTrue(machine.TryTransition(GameState.Scanning));
            Assert.IsTrue(machine.TryTransition(GameState.Placing));
            Assert.IsTrue(machine.TryTransition(GameState.Playing));
            Assert.IsTrue(machine.TryTransition(GameState.Ended));
            Assert.IsTrue(machine.TryTransition(GameState.ReadyToScan));
        }

        [Test]
        public void StateMachine_RejectsIllegalJumpFromBootingToPlaying()
        {
            var machine = new GameStateMachine();
            Assert.IsFalse(machine.TryTransition(GameState.Playing));
            Assert.AreEqual(GameState.Booting, machine.Current);
        }

        [Test]
        public void FixedPool_ReusesInstancesWithoutExceedingCapacity()
        {
            int created = 0;
            var pool = new FixedPool<object>(2, () =>
            {
                created++;
                return new object();
            });

            Assert.AreEqual(2, created);
            Assert.IsTrue(pool.TryRent(out object first));
            Assert.IsTrue(pool.TryRent(out object second));
            Assert.IsFalse(pool.TryRent(out _));
            Assert.AreEqual(0, pool.Available);

            Assert.IsTrue(pool.TryReturn(first));
            Assert.IsTrue(pool.TryReturn(second));
            Assert.IsFalse(pool.TryReturn(new object()));
            Assert.AreEqual(2, pool.Available);
            Assert.AreEqual(2, created);
        }

        [Test]
        public void GameConfig_RejectsOutOfBudgetFrameRate()
        {
            var config = new GameConfig { targetFrameRate = 120 };
            Assert.Throws<ArgumentOutOfRangeException>(() => config.ValidateOrThrow());
        }
    }
}
