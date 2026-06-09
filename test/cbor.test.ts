import { describe, test, expect } from "vitest"
import * as CBOR from "../src/cbor"

type TestCase = [name: string, hex: string, expected: unknown, binaryDifference?: boolean]

function generateUint8Array(data: number[]): Uint8Array {
  return new Uint8Array(data)
}

function hex2arrayBuffer(data: string): ArrayBuffer {
  const length = data.length / 2
  const ret = new Uint8Array(length)
  for (let i = 0; i < length; ++i) {
    ret[i] = parseInt(data.substr(i * 2, 2), 16)
  }
  return ret.buffer
}

function bufferToHex(buf: ArrayBuffer): string {
  const view = new Uint8Array(buf)
  let hex = ""
  for (let i = 0; i < view.length; ++i) {
    hex += (view[i] < 0x10 ? "0" : "") + view[i].toString(16)
  }
  return hex
}

/**
 * Loose deep-equal mirroring QUnit's `assert.deepEqual` semantics:
 *  - NaN equals NaN
 *  - +0 equals -0
 *  - otherwise vitest's structural equality
 */
function expectLooseEqual(actual: unknown, expected: unknown): void {
  if (typeof actual === "number" && typeof expected === "number") {
    if (Number.isNaN(actual) && Number.isNaN(expected)) return
    // eslint-disable-next-line eqeqeq
    expect(actual == expected).toBe(true)
    return
  }
  expect(actual).toEqual(expected)
}

const testcases: TestCase[] = [
  ["PositiveIntegerFix 0", "00", 0],
  ["PositiveIntegerFix 1", "01", 1],
  ["PositiveIntegerFix 10", "0a", 10],
  ["PositiveIntegerFix 23", "17", 23],
  ["PositiveIntegerFix 24", "1818", 24],
  ["PositiveInteger8 25", "1819", 25],
  ["PositiveInteger8 100", "1864", 100],
  ["PositiveInteger16 1000", "1903e8", 1000],
  ["PositiveInteger32 1000000", "1a000f4240", 1000000],
  ["PositiveInteger64 1000000000000", "1b000000e8d4a51000", 1000000000000],
  ["PositiveInteger64 9007199254740991", "1b001fffffffffffff", 9007199254740991],
  ["PositiveInteger64 9007199254740992", "1b0020000000000000", 9007199254740992],
  ["PositiveInteger64 18446744073709551615", "1bffffffffffffffff", 18446744073709551615, true],
  ["NegativeIntegerFix -1", "20", -1],
  ["NegativeIntegerFix -10", "29", -10],
  ["NegativeIntegerFix -24", "37", -24],
  ["NegativeInteger8 -25", "3818", -25],
  ["NegativeInteger8 -26", "3819", -26],
  ["NegativeInteger8 -100", "3863", -100],
  ["NegativeInteger16 -1000", "3903e7", -1000],
  ["NegativeInteger32 -1000000", "3a000f423f", -1000000],
  ["NegativeInteger64 -1000000000000", "3b000000e8d4a50fff", -1000000000000],
  ["NegativeInteger64 -9007199254740992", "3b001fffffffffffff", -9007199254740992],
  ["NegativeInteger64 -18446744073709551616", "3bffffffffffffffff", -18446744073709551616, true],
  ["ByteString []", "40", generateUint8Array([])],
  ["Bytestring [1,2,3,4]", "4401020304", generateUint8Array([1, 2, 3, 4])],
  ["Bytestring [1,2,3,4,5]", "5f42010243030405ff", generateUint8Array([1, 2, 3, 4, 5]), true],
  ["String ''", "60", ""],
  ["String 'a'", "6161", "a"],
  ["String 'IETF'", "6449455446", "IETF"],
  ["String '\"\\'", "62225c", '"\\'],
  ["String '\u00fc' (U+00FC)", "62c3bc", "\u00fc"],
  ["String '\u6c34' (U+6C34)", "63e6b0b4", "\u6c34"],
  ["String '\ud800\udd51' (U+10151)", "64f0908591", "\ud800\udd51"],
  ["String 'streaming'", "7f657374726561646d696e67ff", "streaming", true],
  ["Array []", "80", []],
  ["Array ['a', {'b': 'c'}]", "826161a161626163", ["a", { b: "c" }]],
  ["Array ['a, {_ 'b': 'c'}]", "826161bf61626163ff", ["a", { b: "c" }], true],
  ["Array [1,2,3]", "83010203", [1, 2, 3]],
  ["Array [1, [2, 3], [4, 5]]", "8301820203820405", [1, [2, 3], [4, 5]]],
  ["Array [1, [2, 3], [_ 4, 5]]", "83018202039f0405ff", [1, [2, 3], [4, 5]], true],
  ["Array [1, [_ 2, 3], [4, 5]]", "83019f0203ff820405", [1, [2, 3], [4, 5]], true],
  [
    "Array [1..25]",
    "98190102030405060708090a0b0c0d0e0f101112131415161718181819",
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]
  ],
  [
    "Array [_ 1..25]",
    "9f0102030405060708090a0b0c0d0e0f101112131415161718181819ff",
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
    true
  ],
  ["Array [_ 1, [2, 3], [4, 5]]", "9f01820203820405ff", [1, [2, 3], [4, 5]], true],
  ["Array [_ 1, [2, 3], [_ 4, 5]]", "9f018202039f0405ffff", [1, [2, 3], [4, 5]], true],
  ["Array [_ ]", "9fff", [], true],
  ["Object {}", "a0", {}],
  ["Object {1: 2, 3: 4}", "a201020304", { 1: 2, 3: 4 }, true],
  ["Object {'a': 1, 'b': [2, 3]}", "a26161016162820203", { a: 1, b: [2, 3] }, true],
  [
    "Object {'a': 'A', 'b': 'B', 'c': 'C', 'd': 'D', 'e': 'E'}",
    "a56161614161626142616361436164614461656145",
    { a: "A", b: "B", c: "C", d: "D", e: "E" },
    true
  ],
  ["Object {_ 'a': 1, 'b': [_ 2, 3]}", "bf61610161629f0203ffff", { a: 1, b: [2, 3] }, true],
  ["Object {_ 'Fun': true, 'Amt': -2}", "bf6346756ef563416d7421ff", { Fun: true, Amt: -2 }, true],
  ["Tag Self-describe CBOR 0", "d9d9f700", 0, true],
  ["false", "f4", false],
  ["true", "f5", true],
  ["null", "f6", null],
  ["undefined", "f7", undefined],
  ["UnassignedSimpleValue 255", "f8ff", undefined, true],
  ["Float16 0.0", "f90000", 0.0, true],
  ["Float16 -0.0", "f98000", -0.0, true],
  ["Float16 1.0", "f93c00", 1.0, true],
  ["Float16 1.5", "f93e00", 1.5, true],
  ["Float16 65504.0", "f97bff", 65504.0, true],
  ["Float16 5.960464477539063e-8", "f90001", 5.960464477539063e-8, true],
  ["Float16 0.00006103515625", "f90400", 0.00006103515625, true],
  ["Float16 -5.960464477539063e-8", "f98001", -5.960464477539063e-8, true],
  ["Float16 -4.0", "f9c400", -4.0, true],
  ["Float16 +Infinity", "f97c00", Infinity, true],
  ["Float16 NaN", "f97e00", NaN, true],
  ["Float16 -Infinity", "f9fc00", -Infinity, true],
  ["Float32 100000.0", "fa47c35000", 100000.0, true],
  ["Float32 3.4028234663852886e+38", "fa7f7fffff", 3.4028234663852886e38, true],
  ["Float32 +Infinity", "fa7f800000", Infinity, true],
  ["Float32 NaN", "fa7fc00000", NaN, true],
  ["Float32 -Infinity", "faff800000", -Infinity, true],
  ["Float64 1.1", "fb3ff199999999999a", 1.1],
  ["Float64 9007199254740994", "fb4340000000000001", 9007199254740994],
  ["Float64 1.0e+300", "fb7e37e43c8800759c", 1.0e300],
  ["Float64 -4.1", "fbc010666666666666", -4.1],
  ["Float64 -9007199254740994", "fbc340000000000001", -9007199254740994],
  ["Float64 +Infinity", "fb7ff0000000000000", Infinity],
  ["Float64 NaN", "fb7ff8000000000000", NaN, true],
  ["Float64 -Infinity", "fbfff0000000000000", -Infinity]
]

describe("CBOR roundtrip", () => {
  for (const [name, data, expected, binaryDifference] of testcases) {
    test(name, () => {
      expectLooseEqual(CBOR.decode(hex2arrayBuffer(data)), expected)

      const encoded = CBOR.encode(expected as CBOR.CborValue)
      expectLooseEqual(CBOR.decode(encoded), expected)

      if (!binaryDifference) {
        expect(bufferToHex(encoded)).toBe(data)
      }
    })
  }
})

describe("CBOR misc", () => {
  test("Big Array", () => {
    const value = new Array(0x10001)
    for (let i = 0; i < value.length; ++i) value[i] = i
    expect(CBOR.decode(CBOR.encode(value))).toEqual(value)
  })

  test("Big String", () => {
    let value = ""
    for (let i = 0; i < 150000; ++i) value += Math.floor(i % 10).toString()
    expect(CBOR.decode(CBOR.encode(value))).toEqual(value)
  })

  test("Remaining Bytes", () => {
    expect(() => CBOR.decode(new ArrayBuffer(2))).toThrow()
  })

  test("Invalid length encoding", () => {
    expect(() => CBOR.decode(hex2arrayBuffer("1e"))).toThrow()
  })

  test("Invalid length", () => {
    expect(() => CBOR.decode(hex2arrayBuffer("1f"))).toThrow()
  })

  test("Invalid indefinite length element type", () => {
    expect(() => CBOR.decode(hex2arrayBuffer("5f00"))).toThrow()
  })

  test("Invalid indefinite length element length", () => {
    expect(() => CBOR.decode(hex2arrayBuffer("5f5f"))).toThrow()
  })

  test("Tagging", () => {
    class TaggedValue {
      constructor(
        public value: unknown,
        public tag: number
      ) {}
    }
    class SimpleValue {
      constructor(public value: number) {}
    }

    const arrayBuffer = hex2arrayBuffer("83d81203d9456708f8f0")
    const decoded = CBOR.decode(
      arrayBuffer,
      (value, tag) => new TaggedValue(value, tag),
      value => new SimpleValue(value)
    ) as Array<TaggedValue | SimpleValue>

    expect(decoded[0]).toBeInstanceOf(TaggedValue)
    expect((decoded[0] as TaggedValue).value).toBe(3)
    expect((decoded[0] as TaggedValue).tag).toBe(0x12)
    expect(decoded[1]).toBeInstanceOf(TaggedValue)
    expect((decoded[1] as TaggedValue).value).toBe(8)
    expect((decoded[1] as TaggedValue).tag).toBe(0x4567)
    expect(decoded[2]).toBeInstanceOf(SimpleValue)
    expect((decoded[2] as SimpleValue).value).toBe(0xf0)
  })
})
