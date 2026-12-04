package expo.modules.bearbellengine

/** Mirrors the JS `PurchaseResult` enum (Spec §14.4). */
enum class PurchaseResult(val raw: String) {
  PURCHASED("purchased"),
  CANCELLED("cancelled"),
  PENDING("pending"),
  FAILED("failed"),
}
