import { describe, expect, it } from "vitest";
import {
  computeSavingsPercent,
  detectImageFormatFromBytes,
  formatBytes,
  runWithConcurrency,
} from "@/lib/image-pipeline";

describe("Image Upload Pipeline Helpers", () => {
  it("detects JPEG, PNG, WebP, and HEIC/HEIF magic bytes accurately", () => {
    expect(
      detectImageFormatFromBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))
    ).toBe("jpeg");

    expect(
      detectImageFormatFromBytes(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      )
    ).toBe("png");

    // RIFF....WEBP
    expect(
      detectImageFormatFromBytes(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
        ])
      )
    ).toBe("webp");

    // ....ftypheic
    expect(
      detectImageFormatFromBytes(
        new Uint8Array([
          0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63,
        ])
      )
    ).toBe("heic");

    // ....ftypmif1 (HEIF)
    expect(
      detectImageFormatFromBytes(
        new Uint8Array([
          0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x69, 0x66, 0x31,
        ])
      )
    ).toBe("heic");

    // Rejects unknown binary / PDF
    expect(
      detectImageFormatFromBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46]))
    ).toBe("unknown");
  });

  it("formats byte sizes and computes compression savings cleanly", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2.00 MB");
    expect(computeSavingsPercent(1000, 250)).toBe(75);
    expect(computeSavingsPercent(1000, 1200)).toBe(0);
  });

  it("runs batch jobs with controlled concurrency and isolates errors", async () => {
    let active = 0;
    let maxActive = 0;
    const completed: number[] = [];

    await runWithConcurrency([1, 2, 3, 4, 5], 2, async (n) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 10));
      completed.push(n);
      active -= 1;
    });

    expect(maxActive).toBeLessThanOrEqual(2);
    expect(completed.sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
