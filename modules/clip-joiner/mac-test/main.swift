import AVFoundation
import Foundation

// Usage: join-test <output> <input>...   Prints the output URI or the error, exits 0 or 1.
let args = Array(CommandLine.arguments.dropFirst())
ClipJoin.join(inputs: Array(args.dropFirst()), output: args[0]) { result in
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
