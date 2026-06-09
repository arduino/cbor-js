# cbor-js

The Concise Binary Object Representation (CBOR) data format ([RFC 7049](http://tools.ietf.org/html/rfc7049)) implemented in pure JavaScript.

## Install

```sh
npm install @arduino/cbor-js
```

## API

The package exports two functions:

`encode(value)`

> Take a JavaScript value and return it encoded as an `ArrayBuffer`.

`decode(data)`

> Take an `ArrayBuffer` (or `ArrayBufferLike`) and return the decoded JavaScript value.

## Usage

ESM:

```js
import { encode, decode } from "@arduino/cbor-js"

const initial = { Hello: "World" }
const encoded = encode(initial)
const decoded = decode(encoded)
```

CommonJS:

```js
const { encode, decode } = require("@arduino/cbor-js")
```

After running this example `initial` and `decoded` represent the same value.

### Combination with WebSocket

The API plays well with the `WebSocket` object in the browser:

```js
import { encode, decode } from "@arduino/cbor-js"

const websocket = new WebSocket(url)
websocket.binaryType = "arraybuffer"

websocket.onmessage = event => {
  const message = decode(event.data)
}

websocket.send(encode(message))
```
