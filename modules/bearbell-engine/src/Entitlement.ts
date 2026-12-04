// 이용 상태 — 평생 이용권 구매(또는 iOS 기존 구매자)면 Unlocked, 아니면 Trial (docs/Spec.md §14.2)
export enum Entitlement {
  Unlocked = 'unlocked',
  Trial = 'trial',
}
