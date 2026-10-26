import { NativeModule, requireNativeModule } from 'expo';

import { Entitlement } from './Entitlement';
import { PurchaseResult } from './PurchaseResult';
import { RunningChangeSource } from './RunningChangeSource';
import { Sensitivity } from './Sensitivity';

export type RunningChangeEvent = {
  isRunning: boolean;
  source: RunningChangeSource;
  sensitivity: Sensitivity;
};

export type EntitlementChangeEvent = {
  entitlement: Entitlement;
};

// 스토어가 현지 통화로 만든 가격 문자열 (docs/Spec.md §14.4)
export type UnlockProduct = {
  displayPrice: string;
};

export type BearbellEngineEvents = {
  onRunningChange: (event: RunningChangeEvent) => void;
  onEntitlementChange: (event: EntitlementChangeEvent) => void;
};

declare class BearbellEngineModule extends NativeModule<BearbellEngineEvents> {
  start(sensitivity: Sensitivity): Promise<void>;
  stop(): Promise<void>;
  setSensitivity(sensitivity: Sensitivity): void;
  ringOnce(): void;
  getEntitlement(): Entitlement;
  refreshEntitlement(): Promise<Entitlement>;
  getUnlockProduct(): Promise<UnlockProduct | null>;
  purchaseUnlock(): Promise<PurchaseResult>;
  restorePurchases(): Promise<Entitlement>;
}

export default requireNativeModule<BearbellEngineModule>('BearbellEngine');
