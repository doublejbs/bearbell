import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { type RunningChangeEvent } from '../../../modules/bearbell-engine/src/BearbellEngineModule';
import { Entitlement } from '../../../modules/bearbell-engine/src/Entitlement';
import { RunningChangeSource } from '../../../modules/bearbell-engine/src/RunningChangeSource';
import { Sensitivity } from '../../../modules/bearbell-engine/src/Sensitivity';
import {
  addRunningChangeListener,
  ringBell,
  setEngineSensitivity,
  startEngine,
  stopEngine,
} from '../../engine/BearbellEngine';
import {
  endLiveActivities,
  setLiveActivityArmed,
  startLiveActivity,
  updateLiveActivity,
} from '../../liveActivity/LiveActivityController';
import useTrialCountdown from './useTrialCountdown';

type Params = {
  entitlement: Entitlement;
  onRequestUnlockSheet: () => void;
};

const checkIsTrialStopSource = (source: RunningChangeSource) =>
  source === RunningChangeSource.TrialLimit || source === RunningChangeSource.TrialBackground;

const useMainScreenState = ({ entitlement, onRequestUnlockSheet }: Params) => {
  const [isArmed, setIsArmed] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [sensitivity, setSensitivity] = useState<Sensitivity>(Sensitivity.Mid);
  const [ringToken, setRingToken] = useState(0);
  const { remainingSeconds, startCountdown, resetCountdown } = useTrialCountdown();
  const isArmedRef = useRef(false);
  const entitlementRef = useRef(entitlement);
  const onRequestUnlockSheetRef = useRef(onRequestUnlockSheet);
  // trialBackground 로 꺼진 뒤 앱이 돌아오면 시트를 1회 띄우기 위한 표시 (docs/Spec.md §14.5)
  const isUnlockSheetPendingRef = useRef(false);
  const isTogglingRef = useRef(false);
  // 켜기 처리 중 감도가 바뀌어도 최신 값을 읽을 수 있도록 ref 로 동기화한다 (docs/Spec.md §2.1)
  const sensitivityRef = useRef<Sensitivity>(Sensitivity.Mid);
  // 토글 처리 중 앱 밖 이벤트가 오면 기록해, 토글 결과가 이벤트 값을 덮어쓰지 않게 한다 (docs/Spec.md §2.0)
  const externalEventDuringToggleRef = useRef(false);

  // JS 가 이번 세션에서 직접 시작한 체험만 남은 시간을 보여준다 — 시작 시각을 모르는 실행(복원·환불)은 null (docs/Spec.md §14.5)
  const trialRemainingSeconds =
    isArmed && entitlement === Entitlement.Trial ? remainingSeconds : null;

  // 꺼지면 카운트다운도 지워, 이후 앱 밖에서 켜진 실행에 이전 시작 시각이 남지 않게 한다
  const updateIsArmed = useCallback(
    (nextIsArmed: boolean) => {
      isArmedRef.current = nextIsArmed;
      setIsArmed(nextIsArmed);

      if (!nextIsArmed) {
        resetCountdown();
      }
    },
    [resetCountdown],
  );

  // 체험 중에는 Live Activity 를 만들지 않는다 (docs/Spec.md §14.3)
  const checkCanShowLiveActivity = useCallback(
    () => entitlementRef.current === Entitlement.Unlocked,
    [],
  );

  useEffect(() => {
    onRequestUnlockSheetRef.current = onRequestUnlockSheet;
  }, [onRequestUnlockSheet]);

  // 체험 도중 구매하면 엔진을 끄지 않고 그대로 Unlocked 로 넘어가며 Live Activity 를 새로 시작한다 (docs/Spec.md §14.3)
  useEffect(() => {
    const previousEntitlement = entitlementRef.current;

    entitlementRef.current = entitlement;

    const isUnlockedDuringTrial =
      previousEntitlement === Entitlement.Trial && entitlement === Entitlement.Unlocked;

    if (!isUnlockedDuringTrial) {
      return;
    }

    // 실행은 이제 제한이 없다 — 나중에 환불로 Trial 이 돼도 네이티브는 이 실행을 끝까지 두므로 카운트다운을 지운다
    resetCountdown();

    if (isArmedRef.current) {
      startLiveActivity(sensitivityRef.current);
    }
  }, [entitlement, resetCountdown]);

  // 백그라운드 정지 뒤 앱이 다시 화면에 보이면 구매 시트를 1회 요청한다 (docs/Spec.md §14.5)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active' || !isUnlockSheetPendingRef.current) {
        return;
      }

      isUnlockSheetPendingRef.current = false;
      onRequestUnlockSheetRef.current();
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // 앱 밖(Live Activity·알림 버튼)에서 바뀐 켜짐 상태와 복원 상태를 화면과 Live Activity 에 맞춘다 (docs/Spec.md §2.0)
  // 마운트 시 엔진을 끄지 않고 복원 이벤트(source: restore)로 현재 상태를 따른다 (docs/Spec.md §1.6)
  // 토글 처리 중이어도 네이티브가 알린 값을 우선한다
  useEffect(() => {
    const handleRunningChange = (event: RunningChangeEvent) => {
      if (event.source === RunningChangeSource.App) {
        return;
      }

      // 토글 처리 중 도착한 복원 이벤트는 앱 자신의 전환과 겹친 것이므로 무시한다 (docs/Spec.md §2.0)
      if (event.source === RunningChangeSource.Restore && isTogglingRef.current) {
        return;
      }

      if (isTogglingRef.current) {
        externalEventDuringToggleRef.current = true;
      }

      // 체험 중 네이티브가 끈 경우 — Live Activity 는 없으므로 건드리지 않고 구매 시트를 요청한다 (docs/Spec.md §14.3, §14.5)
      if (checkIsTrialStopSource(event.source)) {
        updateIsArmed(false);

        const isAppVisible = AppState.currentState === 'active';

        // 120초 제한은 화면에서 바로, 백그라운드 정지는 앱이 돌아왔을 때 띄운다
        if (event.source === RunningChangeSource.TrialLimit || isAppVisible) {
          isUnlockSheetPendingRef.current = false;
          onRequestUnlockSheetRef.current();
        } else {
          isUnlockSheetPendingRef.current = true;
        }

        return;
      }

      // 복원 등 앱 밖에서 알린 켜짐은 카운트다운을 새로 시작하지 않는다 — 시작 시각을 모르므로 §1.3 문구를 쓴다
      updateIsArmed(event.isRunning);

      if (event.source === RunningChangeSource.Restore) {
        // 복원은 감도도 따른다 — 네이티브가 이미 가진 값이므로 엔진에 다시 보내지 않는다
        sensitivityRef.current = event.sensitivity;
        setSensitivity(event.sensitivity);
      }

      // 체험 중 켜짐은 Live Activity 로 보여주지 않는다 (docs/Spec.md §14.3)
      if (event.isRunning && !checkCanShowLiveActivity()) {
        return;
      }

      // 앱 밖에서 일어난 변화는 end 하지 않고 켜짐/꺼짐 props 로 갱신한다 — 기다리지 않는다
      setLiveActivityArmed(event.isRunning, sensitivityRef.current);
    };

    const subscription = addRunningChangeListener(handleRunningChange);

    return () => {
      subscription.remove();
    };
  }, [updateIsArmed, checkCanShowLiveActivity]);

  const handleToggle = useCallback(async () => {
    if (isTogglingRef.current) {
      return;
    }

    isTogglingRef.current = true;
    externalEventDuringToggleRef.current = false;
    setIsToggling(true);

    try {
      if (isArmedRef.current) {
        await stopEngine();

        // 처리 중 앱 밖 이벤트가 상태를 정했으면 덮어쓰지 않는다
        if (externalEventDuringToggleRef.current) {
          return;
        }

        updateIsArmed(false);
        // 엔진 상태를 되돌리지 않도록 Live Activity 는 기다리지 않는다
        endLiveActivities();
      } else {
        const startedSensitivity = sensitivityRef.current;

        await startEngine(startedSensitivity);

        if (sensitivityRef.current !== startedSensitivity) {
          setEngineSensitivity(sensitivityRef.current);
        }

        // 처리 중 앱 밖 이벤트가 상태를 정했으면 덮어쓰지 않는다
        if (externalEventDuringToggleRef.current) {
          return;
        }

        updateIsArmed(true);

        // JS 가 직접 시작한 체험만 카운트다운한다 (docs/Spec.md §14.5)
        if (!checkCanShowLiveActivity()) {
          startCountdown();

          return;
        }

        startLiveActivity(sensitivityRef.current);
      }
    } catch (error) {
      // 시작 실패 시 꺼짐 유지, 중지 실패 시 켜짐 유지
      console.warn('bearbell 엔진 토글 실패', error);
    } finally {
      isTogglingRef.current = false;
      externalEventDuringToggleRef.current = false;
      setIsToggling(false);
    }
  }, [updateIsArmed, startCountdown, checkCanShowLiveActivity]);

  const handleSelectSensitivity = useCallback((nextSensitivity: Sensitivity) => {
    sensitivityRef.current = nextSensitivity;
    setSensitivity(nextSensitivity);
    setEngineSensitivity(nextSensitivity);

    if (isArmedRef.current && checkCanShowLiveActivity()) {
      updateLiveActivity(nextSensitivity);
    }
  }, [checkCanShowLiveActivity]);

  const handleRing = useCallback(() => {
    ringBell();
    setRingToken((prev) => prev + 1);
  }, []);

  return {
    isArmed,
    isToggling,
    sensitivity,
    ringToken,
    trialRemainingSeconds,
    handleToggle,
    handleSelectSensitivity,
    handleRing,
  };
};

export default useMainScreenState;
