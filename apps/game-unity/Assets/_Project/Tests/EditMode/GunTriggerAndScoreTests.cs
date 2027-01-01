using System;
using AntiGraAR.Core;
using AntiGraAR.Core.Interfaces;
using AntiGraAR.Core.Modes;
using NUnit.Framework;

namespace AntiGraAR.Tests.EditMode
{
    public sealed class GunTriggerAndScoreTests
    {
        [Test]
        public void SemiAuto_FiresOnceWhenTriggerHeldContinuously()
        {
            var trigger = new GunTriggerProcessor(debounceSeconds: 0.025, fireRateRps: 10f, FireMode.SemiAuto);

            Assert.IsTrue(trigger.Evaluate(rawPressed: true, nowSeconds: 1.000));
            Assert.IsFalse(trigger.Evaluate(rawPressed: true, nowSeconds: 1.150));
            Assert.IsFalse(trigger.Evaluate(rawPressed: true, nowSeconds: 2.000));

            // Release cleanly past debounce, then pull again -> fires second shot.
            Assert.IsFalse(trigger.Evaluate(rawPressed: false, nowSeconds: 2.050));
            Assert.IsTrue(trigger.Evaluate(rawPressed: true, nowSeconds: 2.100));
        }

        [Test]
        public void Trigger_RejectsMechanicalSwitchBounce()
        {
            var trigger = new GunTriggerProcessor(debounceSeconds: 0.030, fireRateRps: 20f, FireMode.SemiAuto);

            Assert.IsTrue(trigger.Evaluate(true, 1.000));
            // Bouncy release/press within 30ms must be ignored.
            Assert.IsFalse(trigger.Evaluate(false, 1.010));
            Assert.IsFalse(trigger.Evaluate(true, 1.020));
        }

        [Test]
        public void BurstMode_FiresExactBurstCountPerPull()
        {
            var trigger = new GunTriggerProcessor(debounceSeconds: 0.02, fireRateRps: 10f, FireMode.Burst, burstCount: 3);

            Assert.IsTrue(trigger.Evaluate(true, 0.00));
            Assert.IsFalse(trigger.Evaluate(true, 0.05));
            Assert.IsTrue(trigger.Evaluate(true, 0.11));
            Assert.IsTrue(trigger.Evaluate(true, 0.22));
            Assert.IsFalse(trigger.Evaluate(true, 0.35));
        }

        [Test]
        public void FullAuto_FiresEvenCadenceIgnoringOsKeyRepeat()
        {
            var trigger = new GunTriggerProcessor(debounceSeconds: 0.02, fireRateRps: 10f, FireMode.FullAuto);

            int shots = 0;
            for (int ms = 0; ms <= 300; ms += 10)
            {
                if (trigger.Evaluate(true, ms / 1000.0))
                {
                    shots++;
                }
            }

            Assert.AreEqual(4, shots); // t=0.00, 0.10, 0.20, 0.30
        }

        [Test]
        public void GunProfile_RejectsExcessiveBoreSightOffset()
        {
            var profile = new GunProfileConfig { boreSightOffsetX = 0.25f };
            Assert.Throws<ArgumentOutOfRangeException>(() => profile.ValidateOrThrow());
        }

        [Test]
        public void ScoreTracker_TracksCombosCritsAndAccuracy()
        {
            var score = new ScoreTracker(comboWindowSeconds: 2.0f);

            score.RecordShotFired();
            Assert.AreEqual(100, score.RecordHit(100)); // combo 1 -> x1

            score.RecordShotFired();
            Assert.AreEqual(200, score.RecordHit(100, isCritical: true)); // combo 2 -> x1 * crit x2

            score.RecordShotFired();
            Assert.AreEqual(200, score.RecordHit(100)); // combo 3 -> x2

            score.RecordShotFired(); // miss

            Assert.AreEqual(500, score.Score);
            Assert.AreEqual(3, score.MaxCombo);
            Assert.AreEqual(1, score.CriticalHits);
            Assert.AreEqual(75f, score.AccuracyPercent, 0.01f);

            // Timer expires -> combo resets.
            score.Tick(2.1f);
            Assert.AreEqual(0, score.CurrentCombo);
        }
    }
}
