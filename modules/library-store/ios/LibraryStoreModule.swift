import ExpoModulesCore
import StoreKit

private let libraryID = "com.colibricodellc.colombianspanish.library.v1"
private enum StoreFailure: Error {
  case unavailable, unverified
}

private func libraryProduct() async throws -> Product? {
  try await Product.products(for: [libraryID]).first {
    $0.id == libraryID && $0.type == .nonConsumable
  }
}

private func ownsLibrary() async throws -> Bool {
  for await result in Transaction.currentEntitlements {
    switch result {
    case .verified(let transaction):
      if transaction.productID == libraryID && transaction.productType == .nonConsumable
        && transaction.revocationDate == nil && transaction.expirationDate == nil {
        return true
      }
    case .unverified(let transaction, _):
      if transaction.productID == libraryID { throw StoreFailure.unverified }
    }
  }
  return false
}

@MainActor
private func buyLibrary(_ displayedPrice: String) async throws -> String {
  guard let product = try await libraryProduct(), product.displayPrice == displayedPrice else {
    throw StoreFailure.unavailable
  }
  switch try await product.purchase() {
  case .success(.verified(let transaction)):
    guard transaction.productID == libraryID, transaction.productType == .nonConsumable,
          transaction.revocationDate == nil, transaction.expirationDate == nil else {
      throw StoreFailure.unverified
    }
    await transaction.finish()
    return "purchased"
  case .success(.unverified(_, _)): throw StoreFailure.unverified
  case .userCancelled: return "cancelled"
  case .pending: return "pending"
  @unknown default: throw StoreFailure.unavailable
  }
}

public final class LibraryStoreModule: Module {
  private var updates: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("LibraryStore")
    Events("libraryChanged")

    AsyncFunction("product") { () async throws -> [String: String]? in
      guard let product = try await libraryProduct() else { return nil }
      return ["identifier": product.id, "priceString": product.displayPrice]
    }
    AsyncFunction("ownsLibrary") { () async throws -> Bool in
      try await ownsLibrary()
    }
    AsyncFunction("purchase") { (price: String) async throws -> String in
      try await buyLibrary(price)
    }
    AsyncFunction("restore") { () async throws -> String in
      do {
        try await AppStore.sync()
      } catch StoreKitError.userCancelled {
        return "cancelled"
      }
      return try await ownsLibrary() ? "restored" : "nothing"
    }

    OnStartObserving { [weak self] in
      self?.updates?.cancel()
      self?.updates = Task { [weak self] in
        for await update in Transaction.updates {
          guard !Task.isCancelled else { return }
          guard case .verified(let transaction) = update,
                transaction.productID == libraryID,
                transaction.productType == .nonConsumable else { continue }
          // Re-read the complete entitlement set even for refunds and Ask to Buy.
          guard let active = try? await ownsLibrary(), !Task.isCancelled else { continue }
          self?.sendEvent("libraryChanged", ["active": active])
          await transaction.finish()
        }
      }
    }
    OnStopObserving { [weak self] in self?.updates?.cancel() }
    OnDestroy { [weak self] in self?.updates?.cancel() }
  }
}
