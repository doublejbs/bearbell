import { NativeModule, registerWebModule } from 'expo';

import type { BearbellEngineEvents } from './BearbellEngineModule';
import { Entitlement } from './Entitlement';
import { PurchaseResult } from './PurchaseResult';

// 웹은 지원하지 않는다 — 모든 호출은 no-op, 이용 상태는 항상 Unlocked (docs/Spec.md §14.4)
class BearbellEngineModule extends NativeModule<BearbellEngineEvents> {
  start = async () => {};

  stop = async () => {};

  setSensitivity = () => {};

  ringOnce = () => {};

  getEntitlement = () => Entitlement.Unlocked;

  refreshEntitlement = async () => Entitlement.Unlocked;

  getUnlockProduct = async () => null;

  purchaseUnlock = async () => PurchaseResult.Failed;

  restorePurchases = async () => Entitlement.Unlocked;
}

export default registerWebModule(BearbellEngineModule, 'BearbellEngine');
