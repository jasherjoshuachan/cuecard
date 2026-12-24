import AVFoundation
import Foundation

// Usage: join-test <output> <input>[@start-end]...   Prints the output URI or the error, exits 0 or 1.
let args = Array(CommandLine.arguments.dropFirst())
let inputs = args.dropFirst().map { arg -> ClipJoin.Input in
  let parts = arg.components(separatedBy: "@")
  let ends = parts.count > 1 ? parts[1].split(separator: "-").map { Double($0) } : [nil, nil]
  return ClipJoin.Input(path: parts[0], start: ends[0], end: ends[1])
}
ClipJoin.join(inputs: inputs, output: args[0]) { result in
  switch result {
  case .success(let uri):
    print(uri)
    exit(0)
  case .failure(let e):
    FileHandle.standardError.write("ERROR \(e) | \((e as NSError).userInfo)\n".data(using: .utf8)!)
    exit(1)
  }
}
dispatchMain()
