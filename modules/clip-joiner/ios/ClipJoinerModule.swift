import ExpoModulesCore

/// Expo bridge for ClipJoin (the join logic lives in ClipJoin.swift so it can be tested on a Mac).
public class ClipJoinerModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ClipJoiner")

    AsyncFunction("join") { (inputs: [String], output: String, promise: Promise) in
      ClipJoin.join(inputs: inputs, output: output) { result in
        switch result {
        case .success(let uri): promise.resolve(uri)
        case .failure(let error): promise.reject("ERR_JOIN", error.localizedDescription)
        }
      }
    }
  }
}
