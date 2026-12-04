package expo.modules.bearbellengine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Spec §14.8 TrialGate 시나리오 — iOS TrialGate 테스트와 같은 시나리오. */
class TrialGateTest {
  private var nowMillis = 1_000_000L
  private val gate = TrialGate { nowMillis }

  private fun advance(millis: Long) {
    nowMillis += millis
  }

  @Test
  fun keepsRunningJustBeforeLimit() {
    gate.onEngineStarted()
    advance(119_900)

    assertNull(gate.check())
    assertTrue(gate.isActive)
    assertEquals(100L, gate.remainingMillis())
  }

  @Test
  fun stopsAtLimitWithTrialLimit() {
    gate.onEngineStarted()
    advance(120_000)

    assertEquals(RunningChangeSource.TRIAL_LIMIT, gate.check())
    assertFalse(gate.isActive)

    // 한 번 정지 판정이 나면 다시 나오지 않는다
    assertNull(gate.check())
  }

  @Test
  fun stopsOnBackgroundWithTrialBackground() {
    gate.onEngineStarted()
    advance(5_000)

    assertEquals(RunningChangeSource.TRIAL_BACKGROUND, gate.onEnterBackground())
    assertFalse(gate.isActive)
    assertNull(gate.onEnterBackground())
  }

  @Test
  fun backgroundAfterLimitReportsTrialLimit() {
    gate.onEngineStarted()
    advance(130_000)

    assertEquals(RunningChangeSource.TRIAL_LIMIT, gate.onEnterBackground())
    assertFalse(gate.isActive)
  }

  @Test
  fun keepsRunningWhileOnlyPaused() {
    // Android에는 resign active 가 없다 — 백그라운드(onStop) 없이 시간만 흐르면 계속
    gate.onEngineStarted()
    advance(60_000)

    assertNull(gate.check())
    assertTrue(gate.isActive)
  }

  @Test
  fun unlockMidTrialReleasesTimerAndBackgroundStop() {
    gate.onEngineStarted()
    advance(10_000)
    gate.updateEntitlement(Entitlement.UNLOCKED)
    advance(200_000)

    assertFalse(gate.isActive)
    assertNull(gate.check())
    assertNull(gate.onEnterBackground())
    assertNull(gate.remainingMillis())
  }

  @Test
  fun unlockedRunHasNoGate() {
    gate.updateEntitlement(Entitlement.UNLOCKED)
    gate.onEngineStarted()
    advance(500_000)

    assertFalse(gate.isActive)
    assertNull(gate.check())
    assertNull(gate.onEnterBackground())
  }

  @Test
  fun restartBeginsNewWindow() {
    gate.onEngineStarted()
    advance(120_000)
    assertEquals(RunningChangeSource.TRIAL_LIMIT, gate.check())

    gate.onEngineStarted()
    advance(119_000)

    assertNull(gate.check())
    assertEquals(1_000L, gate.remainingMillis())
  }

  @Test
  fun repeatedStartWhileRunningKeepsOriginalWindow() {
    // 실행 중 start 는 감도 갱신일 뿐 120초를 다시 시작하지 않는다
    gate.onEngineStarted()
    advance(100_000)
    gate.onEngineStarted()
    advance(20_000)

    assertEquals(RunningChangeSource.TRIAL_LIMIT, gate.check())
  }

  @Test
  fun stoppedEngineClearsGate() {
    gate.onEngineStarted()
    gate.onEngineStopped()
    advance(200_000)

    assertNull(gate.check())
    assertNull(gate.onEnterBackground())
  }

  @Test
  fun externalStartRejectedOnlyInTrial() {
    assertTrue(gate.canStart(RunningChangeSource.APP))
    assertFalse(gate.canStart(RunningChangeSource.NOTIFICATION))
    assertFalse(gate.canStart(RunningChangeSource.LIVE_ACTIVITY))

    gate.updateEntitlement(Entitlement.UNLOCKED)

    assertTrue(gate.canStart(RunningChangeSource.APP))
    assertTrue(gate.canStart(RunningChangeSource.NOTIFICATION))
    assertTrue(gate.canStart(RunningChangeSource.LIVE_ACTIVITY))
  }

  @Test
  fun trialSourceRawValuesMatchJsEnum() {
    assertEquals("trialLimit", RunningChangeSource.TRIAL_LIMIT.raw)
    assertEquals("trialBackground", RunningChangeSource.TRIAL_BACKGROUND.raw)
  }
}
