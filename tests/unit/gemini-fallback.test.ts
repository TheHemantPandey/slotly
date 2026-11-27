import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const createMock = vi.fn();

vi.mock("@google/genai", () => {
  return {
    GoogleGenAI: class {
      interactions = {
        create: createMock,
      };
    },
  };
});

describe("Gemini Flash Auto-Fallback", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env = { ...originalEnv, GEMINI_API_KEY: "test-key" };
    delete process.env.GEMINI_MODEL;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("falls back to gemini-flash-latest on 404 and caches the working model", async () => {
    createMock
      .mockRejectedValueOnce(new Error("404 NOT_FOUND: model gemini-3.8-flash is not found"))
      .mockResolvedValueOnce({ status: "completed", output_text: "Hello from latest flash!" })
      .mockResolvedValueOnce({ status: "completed", output_text: "Second turn!" });

    const { runGeminiAssistant } = await import("@/lib/server/gemini");

    const first = await runGeminiAssistant({ message: "Hi" });
    expect(first.success).toBe(true);
    expect(first.reply).toBe("Hello from latest flash!");
    expect(createMock).toHaveBeenCalledTimes(2);
    expect(createMock.mock.calls[0][0].model).toBe("gemini-3.8-flash");
    expect(createMock.mock.calls[1][0].model).toBe("gemini-flash-latest");

    // Second request should go straight to the cached working model without a 404 call
    const second = await runGeminiAssistant({ message: "Hi again" });
    expect(second.success).toBe(true);
    expect(second.reply).toBe("Second turn!");
    expect(createMock).toHaveBeenCalledTimes(3);
    expect(createMock.mock.calls[2][0].model).toBe("gemini-flash-latest");
  });

  it("does not retry fallback models on 429 quota/rate-limit errors", async () => {
    createMock.mockRejectedValueOnce(
      new Error("429 RESOURCE_EXHAUSTED: quota exceeded")
    );

    const { runGeminiAssistant } = await import("@/lib/server/gemini");

    const res = await runGeminiAssistant({ message: "Hi" });
    expect(res.success).toBe(false);
    expect(res.error).toBe("QUOTA_EXHAUSTED_RPM");
    expect(createMock).toHaveBeenCalledTimes(1);
  });
});
