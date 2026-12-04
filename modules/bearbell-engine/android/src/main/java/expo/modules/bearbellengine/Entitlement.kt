package expo.modules.bearbellengine

/** Mirrors the JS `Entitlement` enum (Spec §14.2). */
enum class Entitlement(val raw: String) {
  UNLOCKED("unlocked"),
  TRIAL("trial");

  companion object {
    // 캐시가 없거나 알 수 없는 값이면 체험 — Android는 첫 출시부터 무료라 기존 구매자 판정이 없다 (Spec §14.1)
    fun from(raw: String?): Entitlement = entries.firstOrNull { it.raw == raw } ?: TRIAL
  }
}
