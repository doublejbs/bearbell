import ExpoModulesCore

final class AudioSessionActivationException: GenericException<String>, @unchecked Sendable {
  override var reason: String {
    "Failed to activate the audio session: \(param)"
  }
}

final class AudioOutputStartException: GenericException<String>, @unchecked Sendable {
  override var reason: String {
    "Failed to start the audio output: \(param)"
  }
}

public class BearbellEngineModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BearbellEngine")

    Events("onRunningChange", "onEntitlementChange")

    OnCreate { [weak self] in
      guard let self else {
        return
      }

      // Called on main after every actual transition, including Live Activity button toggles.
      BellEngine.shared.setRunningChangeHandler(owner: self) { [weak self] isRunning, source, sensitivity in
        self?.sendEvent("onRunningChange", [
          "isRunning": isRunning,
          "source": source.rawValue,
          "sensitivity": sensitivity.rawValue,
        ])
      }

      // Called on main only when the entitlement actually changes (purchase, refund, store re-check).
      BellEngine.shared.setEntitlementChangeHandler(owner: self) { [weak self] entitlement in
        self?.sendEvent("onEntitlementChange", ["entitlement": entitlement.rawValue])
      }
    }

    // Runs off-main (module queue) when JS adds its first listener; report the current state once
    // so a UI mounted after an out-of-app start (Live Activity) restores running state and sensitivity.
    OnStartObserving("onRunningChange") {
      DispatchQueue.main.async {
        BellEngine.shared.notifyCurrentState(source: .restore)
      }
    }

    // Current entitlement once per subscription, so a UI that mounted with a stale value catches up.
    // Dispatched like the restore event above, after the listener registration completes.
    OnStartObserving("onEntitlementChange") { [weak self] in
      DispatchQueue.main.async {
        self?.sendEvent("onEntitlementChange", ["entitlement": UnlockStore.shared.entitlement.rawValue])
      }
    }

    // Only detach the event handler: the engine must keep running while the app is in the background.
    // After a JS reload the new module re-syncs the UI via the restore event (OnStartObserving).
    OnDestroy { [weak self] in
      guard let self else {
        return
      }

      BellEngine.shared.clearRunningChangeHandler(owner: self)
      BellEngine.shared.clearEntitlementChangeHandler(owner: self)
    }

    // Unchanged signature: the engine decides from the entitlement whether this runs a trial (Spec §14.4).
    AsyncFunction("start") { (sensitivity: String) in
      do {
        _ = try BellEngine.shared.start(sensitivity: sensitivity, source: .app)
      } catch BellEngineError.audioSessionActivationFailed(let underlying) {
        throw AudioSessionActivationException(underlying.localizedDescription)
      } catch BellEngineError.audioOutputStartFailed(let underlying) {
        throw AudioOutputStartException(underlying.localizedDescription)
      }
    }
    .runOnQueue(.main)

    AsyncFunction("stop") {
      BellEngine.shared.stop(source: .app)
    }
    .runOnQueue(.main)

    // Sync functions run on the JS thread; the engine is main-thread confined.
    Function("setSensitivity") { (sensitivity: String) in
      DispatchQueue.main.async {
        BellEngine.shared.setSensitivity(sensitivity)
      }
    }

    Function("ringOnce") {
      DispatchQueue.main.async {
        BellEngine.shared.ringOnce()
      }
    }

    // MARK: - Lifetime unlock (docs/Spec.md §14.4)

    // Cached value, synchronous so the first render shows the right state without a flash.
    Function("getEntitlement") { () -> String in
      UnlockStore.shared.entitlement.rawValue
    }

    AsyncFunction("refreshEntitlement") { () async -> String in
      await UnlockStore.shared.refresh().rawValue
    }

    // `{ displayPrice }` or null when the store cannot be reached.
    AsyncFunction("getUnlockProduct") { () async -> [String: String]? in
      guard let displayPrice = await UnlockStore.shared.displayPrice() else {
        return nil
      }

      return ["displayPrice": displayPrice]
    }

    AsyncFunction("purchaseUnlock") { () async -> String in
      await UnlockStore.shared.purchase().rawValue
    }

    AsyncFunction("restorePurchases") { () async -> String in
      await UnlockStore.shared.restore().rawValue
    }
  }
}
